import { space } from "../../engine/solid.mjs";
import { P, add, clamp, dist, lerp, mod, phase, polar, rad, deg, range, sub, unit, perp } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { cord, dividers, onMap, up } from "./parts.mjs";
import { buoy, card, chartPaper, harbor, page, sandglass, sloop, water } from "./_dead-reckoning.mjs";

// 10 units are 1 kilometer. The harbor is at 0, 0. Everything the boat does follows from these numbers.
const KM = 10, KNOT = 14.4, KNOTS = 5, SPEED = (KNOTS * 1852) / 1000, V = SPEED * KM; // 5 knots is 9.26 kilometers an hour
const LEGS = [60, 60, 115, 115, 50, 50, 60, 60], DRIFT = [0, 1.5], DOUBT = 2.4; // headings hour by hour; the current in km/h; the strongest current we allow for
const SIGHT = Math.sqrt(2 * 6371 * 0.003) * KM; // from eyes 3 meters above the water the sea ends 6.2 kilometers away
const go = (h) => [V * Math.sin(rad(h)), -V * Math.cos(rad(h))];
/** Where the crew thinks it is after t hours, from the log and the compass alone. */
const count = (s, t) => { let p = [0, 0]; for (let i = 0; i < 8 && t > i; i++) p = add(p, go(lerp(LEGS[i], s.head, s.free)), Math.min(1, t - i)); return p; };
/** Where it really is: the same, carried along by the current. */
const real = (s, t) => add(count(s, t), [s.cx, s.cy], t * KM * s.drift);
const FIRST = go(60), START = { head: 60, free: 0, cx: DRIFT[0], cy: DRIFT[1], drift: 1 }, BUOY = add(real(START, 7), [16, 24]);
const GAP = Math.round(6 * Math.hypot(...DRIFT));
/** Where six hours of sailing leave you, in words. */
const ends = (s) => { const d = dist(real(s, 6), BUOY); return d < SIGHT ? "in sight" : `${Math.round(d / KM)} kilometers away`; };
/** How far the circle of doubt has closed when the crew sees the buoy. */
const closed = (s) => phase(s.fix, 0.6, 1);
const at = (x, y, w, h) => [x - FIRST[0], y - FIRST[1], w, h]; // frames in chart coordinates, for the flat views
const vane = (env) => (env.tall ? [171, 134] : [262, 190]), PULL = 44; // the arrow that sets the current: where it starts, and units for each km/h
/** Chart to page and back, looking straight down. */
const flat = (q, env, s) => { const a = rad(env.tall ? s.yt : s.yaw), [x, y] = sub(q, FIRST); return [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)]; };
const chartAt = (p, env, s) => { const a = rad(env.tall ? s.yt : s.yaw); return add(FIRST, [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)]); };
const view = (g, s, env, [dx, dy] = [0, 0]) => { const o = { yaw: env.tall ? s.yt : s.yaw, pitch: env.tall ? lerp(s.pitch, 90, 0.36 * Math.max(s.see, s.dial)) : s.pitch }, // a phone is tall, so it looks at rounds from higher up
 q = space(g, o).p(up(FIRST)); return space(g, { ...o, at: [dx - q[0], dy - q[1]] }); };
const SEA = { wide: 1.9, slab: 8 }, MAP = { chart: 1, plot: 1, slab: 4 };

export default {
  ask: "How do you know where you are when all you can see is water?",
  live: true, still: 3, thumb: 0, strip: [3, 5, 6, 8],
  opening: { yaw: 0, yt: 0, pitch: 34, wide: 0, L: 34, slab: 13, t: 1, rope: 0, run: 0, dial: 0, chart: 0, div: 0, plot: 0, drift: 0, flow: 0, doubt: 0, fix: 0, see: 0, head: 60, free: 0, cx: DRIFT[0], cy: DRIFT[1], glass: 0, calm: 0 },
  frame: [-72, -52, 144, 110], tall: [-72, -90, 144, 190],
  title: { flood: "sea", room: [0, 0, 1, 1], set: { ...SEA, yaw: 138, yt: 138, pitch: 27, L: 39, calm: 1 }, frame: [-80, -60.5, 120, 75], tall: [-27, -58, 54, 74] },
  beats: [
    { say: "From a small boat you can see about 6 kilometers. Past that the Earth curves away. Here, that is water all around, and one piece of water looks like the next.", at: "l", set: { see: 1, yaw: 118, yt: 118, pitch: 44, L: 24 }, frame: [-70, -62, 140, 122], tall: [-52, -116, 116, 186] },
    { say: "So measure two things. First, your speed. Drop a wooden board off the back. It stays where it lands, and the rope runs out as you sail on.", at: "bl", flood: "sea", set: { ...SEA, L: 40, rope: 1, run: 0.17, glass: 1, yaw: 112, yt: 48, pitch: 36 }, frame: [-34, -58, 92, 82], tall: [-44, -70, 66, 116] },
    { say: "The rope has a knot every 14.4 meters. In the 28 seconds of this sandglass, 5 knots run out. You are sailing at 5 knots, about 9 kilometers an hour.", at: "bl", flood: "sea", set: { ...SEA, L: 20, rope: 1, run: 1, glass: 1, yaw: 128, yt: 52, pitch: 52 }, frame: [-22, -34, 156, 88], tall: [-50, -24, 92, 146] },
    { say: "Second, your direction. The compass says which way the bow points. Count around from north, and here it is 60 degrees.", at: "l", flood: "sea", set: { ...SEA, L: 30, dial: 1, pitch: 56 }, room: [0.33, 0, 1, 1], frame: [-46, -45, 92, 80], tall: [-39.5, -74, 79, 126] },
    { say: "Now the chart can tell you where you are. One hour at 9 kilometers an hour is 9 kilometers. Step it off from the harbor along 60 degrees, and make a mark.", at: "bl", set: { ...MAP, L: 38, t: 2, div: 1, pitch: 54, yaw: -10, yt: -14 }, room: [0, 0, 1, 1], frame: [-140, -106, 296, 185], tall: [-100, -122, 138, 221] },
    { say: "Do it again every hour, each time from the last mark. The land is long gone, and you still know where you are. This is dead reckoning.", at: "bl", set: { ...MAP, L: 46, t: 6, pitch: 68, yt: 62 }, room: [0, 0, 1, 1], frame: [-160, -240, 690, 431], tall: [-112, -448, 335, 575] },
    { say: "But the sea\nmoves too, and\nnobody aboard\ncan feel it.", size: "l", at: "r", set: { ...MAP, L: 40, t: 6, slab: 0, pitch: 90, drift: 1, flow: 1, yt: 62 }, frame: at(300, -270, 410, 380), tall: [44, -540, 250, 400] },
    { say: `In 6 hours this current has carried you ${GAP} kilometers from your mark. You can't tell which way, but you can draw a circle wide enough to hold you. It grows every hour.`, at: "bl", set: { ...MAP, L: 40, t: 6, slab: 0, pitch: 90, drift: 1, doubt: 1, yt: 62 }, room: [0, 0, 1, 1], frame: at(-110, -300, 760, 475), tall: [-68, -545, 370, 660] },
    { say: "Then you pass a buoy that is printed on the chart, and the circle shrinks to a point. Count on from there. Speed and time tell you how far you have come, and the compass tells you which way.", at: "r", set: { ...MAP, L: 40, t: 7, slab: 6, pitch: 50, drift: 1, doubt: 1, fix: 1, yt: 62 }, frame: [380, -124, 256, 164], tall: [70, -490, 240, 380] },
  ],
  play: { say: "Steer straight for the buoy, and you miss it by 9 kilometers. Turn the heading until the buoy comes in sight. Then change the current and try again.", at: "r", set: { ...MAP, L: 40, t: 6, slab: 0, pitch: 90, drift: 1, flow: 1, doubt: 0.6, fix: 0, head: 85, free: 1, yt: 72 }, frame: at(-55, -400, 760, 685), tall: [-112, -576, 440, 690] },
  handles: [
    { key: "head", min: 66, max: 94, label: "Heading, in degrees from north", value: (s) => `Heading ${Math.round(s.head)} degrees. After 6 hours the buoy is ${ends(s)}`, from: 10, at: (s, env) => flat(count(s, 6), env, s), drag: (p, s, env) => { const q = chartAt(p, env, s); return { head: mod(deg(Math.atan2(q[0], -q[1])), 360) }; } },
    { keys: ["cx", "cy"], ranges: [[-0.8, 0.8], [-1.5, 1.5]], key: "cx", label: ["Current toward the east, in kilometers an hour", "Current toward the south, in kilometers an hour"], value: (s) => { const m = Math.hypot(s.cx, s.cy); return `${m < 0.05 ? "No current" : `A current of ${m.toFixed(1)} kilometers an hour toward the ${["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"][Math.round(mod(deg(Math.atan2(s.cx, -s.cy)), 360) / 45) % 8]}`}. After 6 hours the buoy is ${ends(s)}`; }, from: 10, at: (s, env) => flat(add(vane(env), [s.cx, s.cy], PULL), env, s), drag: (p, s, env) => { const q = sub(chartAt(p, env, s), vane(env)), m = Math.hypot(q[0] / 0.8, q[1] / 1.5) / PULL, k = m > 1 ? 1 / m : 1; return { cx: (q[0] / PULL) * k, cy: (q[1] / PULL) * k }; } },
  ],
  buttons: [{ name: "sail", label: "Sail 6 hours", from: 10, lasts: 6 }],
  draw(g, s, env) {
    const { look, t } = env, w = view(g, s, env), R = SIGHT * Math.exp(s.wide), L = Math.min(s.L, R * 0.75), hours = s.free > 0.5 && env.since.sail < 6 ? env.since.sail : s.t;
    const me = real(s, hours), guess = P(count(s, hours), me, closed(s));
    const turn = (() => { const i = Math.max(0, Math.ceil(hours) - 1), k = hours - i, a = i ? LEGS[i - 1] : LEGS[0]; return lerp(lerp(a, LEGS[Math.min(7, i)], phase(k, 0, 0.18)), s.head, s.free); })(), h = s.slab;
    if (s.chart > 0.01) { chartPaper(w, look, env); onMap(w, () => plan(g, look, s, env, hours, guess, me), 0.1, { layer: 0.5 }); w.done(); marks(g, w, look, s, env, hours, guess, me); }
    const out = s.run * KNOTS * KNOT * (L / 12), a = rad(turn), F = [Math.sin(a), -Math.cos(a)];
    water(w, look, { at: me, R, h, heading: turn, L, t, off: [-F[0] * out, -F[1] * out], wake: 1 - 0.75 * s.rope - 0.45 * s.dial, near: lerp(7.5, 1.9, s.dial), calm: s.calm });
    if (s.dial > 0.01) onMap(w, () => card(g, look, me, L, turn, s.dial), h, {}), w.done();
    const knots = out > 0.5 ? log(g, w, look, s, me, h, F, out, L) : null;
    if (s.chart > 0.5 && dist(BUOY, me) < R) { const [, far] = [w.p(up(me, h)), w.p(up(BUOY, h))]; if (far[1] < w.p(up(me, h))[1]) buoy(w, look, { at: BUOY, z: h, h: s.L * 0.6, t }), w.done(); }
    sloop(w, look, { at: me, z: h, heading: turn, L, t });
    if (knots) w.done(), knots();
    if (s.see > 0.02) { const k = rad(env.tall ? s.yt : s.yaw), o = w.p(up(me, h)), b = w.p(up(add(me, [Math.cos(k), Math.sin(k)], SIGHT * s.see), h)); g.with({ alpha: phase(s.see, 0.4, 1) }, () => g.dim(o, b, "6 km", { stroke: look.paper, color: look.paper, size: 20, above: true })); }
    if (s.chart > 0.5) over(g, w, look, s, env, hours, guess, me);
    if (s.div > 0.01) { const D = 1.3 * (env.view[3] - env.view[1]) * (1 - phase(s.div, 0.15, 0.85)); steps(g, w, look, s); dividers(view(g, s, env, [-0.24 * D, -D]), look, { a: [0, 0], b: FIRST, long: 124 }).done(); }
    if (s.glass > 0.01) { const [x0, y0, x1, y1] = env.view, H = (y1 - y0) * (env.tall ? 0.2 : 0.3), q = env.tall ? [lerp(x0, x1, 0.2), lerp(y0, y1, lerp(-0.14, 0.24, s.glass))] : [lerp(x0, x1, 0.86), lerp(y0, y1, lerp(-0.2, 0.3, s.glass))]; sandglass(g, look, q, H, s.run); }
  },
  notes: {
    answer: "Start from a place you know. Measure your speed and your direction, and note the time. Speed multiplied by time tells you how far you have gone, and the compass tells you which way. Mark that point, then do the same again from there. The marks slowly drift from the truth, so you correct them when you meet something you know.",
    meet: [["Lindbergh, 1927", "Charles Lindbergh flew alone from New York to Paris with a compass, a clock and his speed. He reached Ireland within 5 kilometers of the line he had planned. He had luck too: the wind on that flight hardly pushed him to the side."], ["Desert ants", "Scientists gave desert ants [tiny stilts](https://doi.org/10.1126/science.1126912) for the walk home. The ants marched straight past their nest, because they judge distance by their steps, and each step was now longer."], ["A phone in a tunnel", "Under a mountain there is no signal from satellites. Many map apps keep the dot moving with the last known speed and direction until the signal comes back."]],
    number: ["14.4 m", "The space between two knots on the rope. A boat that pulls out one of them in 28 seconds covers 1,852 meters in an hour, which is one nautical mile. Sailors still measure speed in knots."],
    wrong: ["If you steer with care, you always know exactly where you are.", "Small errors add up, and careful steering cannot show you a current. Only something from outside can set you right: a lighthouse, a star, a satellite, or a buoy that no storm has moved."],
    about: { name: "Dead reckoning", wiki: "https://en.wikipedia.org/wiki/Dead_reckoning" }, see: ["cartography/magnetic-declination", "cartography/gps", "animals/ant-trail"],
  },
};

/** The rope behind the boat, its knots and the board that stays put. Gives back a function that draws the knots on top. */
function log(g, w, look, s, me, h, F, out, L) {
  const from = add(me, F, -0.49 * L), pt = (d) => { const u = d / Math.max(out, 1e-6), n = perp(F); return add(add(from, F, -d), n, L * 0.05 * Math.sin(d / L * 3.1) * Math.sin(Math.PI * clamp(u))); }, q = (d, z = 0) => w.p(up(pt(d), h + z));
  const lift = (d) => 0.09 * L * Math.max(0, 1 - d / (0.5 * L)) ** 2, rope = range(80, (i) => { const d = (i / 79) * out; return q(d, lift(d)); }), th = L * 0.021;
  onMap(w, () => g.line(range(80, (i) => add(pt((i / 79) * out), [th * 0.8, th * 0.8])), { stroke: look.shadow, thick: th, alpha: 0.3 }), h); w.done();
  g.cord(rope, th, look.straw, { twist: th * 1.5 });
  // the board: a quarter circle of wood, held by three cords
  const e = pt(out), B = 0.17 * L, d = up(e, h), up3 = (x, z) => w.p([d[0] + x * F[1] * -1, d[1] + x * -F[0], d[2] + z]);
  const fan = [up3(0, B * 0.95), ...range(17, (i) => { const a = lerp(-0.25, -0.75, i / 16) * Math.PI; return up3(Math.cos(a) * B, B * 0.95 + Math.sin(a) * B); })];
  g.line([fan[0], fan[4], fan[13]].map((p) => [p, q(Math.max(0, out - 0.32 * L), 0.02 * L)]), { stroke: look.edge, width: 1.1 });
  g.poly(fan, { fill: look.wood, stroke: look.edge, width: 1.3 }).line(range(3, (i) => [P(fan[0], fan[4 + i * 4], 0.25), P(fan[0], fan[4 + i * 4], 0.9)]), { stroke: shade(look.wood, -0.35), width: 0.9 });
  onMap(w, () => g.ellipse(e, B * 1.15, B * 0.5, { stroke: look.paper, width: 1.6, alpha: 0.9 }), h); w.done();
  const u = unit(sub(q(0), q(out))), side = perp(u)[1] < 0 ? perp(u) : perp(u).map((v) => -v); // the numbers stand beside the rope
  return () => range(KNOTS, (i) => { const d = out - (i + 1) * KNOT * (L / 12); if (d < -0.01) return; const c = q(Math.max(0, d), lift(d)), r = Math.max(th * 1.5, 5.5 * g.px); g.circle(c, r, { fill: look.brass, stroke: look.edge, width: 1.1 }).arc(c, r * 0.55, 2.6, 5.4, { stroke: shade(look.brass, 0.5), width: 1.2 }); const a = 0.72 * Math.PI * (1 - phase(d, 0.1 * L, 0.9 * L)), far = r + (15 + 5 * a) * g.px; g.label(String(i + 1), add(add(c, side, Math.cos(a) * far), u, -Math.sin(a) * far), { size: 22, bold: true, color: look.paper }); }); // a number swings round its knot, clear of the stern
}
/** What the navigator draws on the chart, and what the sea does unseen. */
function plan(g, look, s, env, hours, guess, me) {
  const E = look.edge, n = Math.floor(hours + 1e-6), { x0, y0, x1, y1 } = page(env.tall);
  harbor(g, look);
  if (s.flow > 0.01) { const m = Math.hypot(s.cx, s.cy); if (m > 0.05) for (let i = 0; i < 6; i++) for (let j = -1; j < 5; j++) { const d = [s.cx / m, s.cy / m], k = mod(env.t * 0.16 + i * 0.37 + j * 0.61, 1), c0 = [110 + i * 128 + (j & 1) * 50, -290 + j * 118], c = add(c0, d, (k - 0.5) * 34), l = 13 + 9 * m; if (dist(c0, vane(env)) < 100 || dist(c0, [606, 262]) < 90 || c0[0] > x1 - 30) continue; g.arrow(add(c, d, -l), add(c, d, l), { stroke: look.sea, width: 3.6, head: 15, alpha: s.flow * Math.sin(k * Math.PI) }); } }
  if (s.doubt > 0.01) g.with({ clip: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }, () => {
    const k = closed(s), round = (c, r, a) => r > 0.5 && g.circle(c, r, { fill: look.straw, alpha: 0.22 * s.doubt * a }).circle(c, r, { stroke: E, width: 1.2, dash: [3, 5], alpha: 0.75 * s.doubt * a });
    range(n + 1, (i) => round(count(s, i), i * DOUBT * KM, clamp((hours - i) * 3) * (1 - 0.75 * k)));
    for (const j of [0, 0.2, 0.36, 0.5]) if (k > j) round(P(count(s, hours), me, j), hours * DOUBT * KM * (1 - j), 1); // the rings it leaves as it closes in on the boat
    round(guess, hours * DOUBT * KM * (1 - k), 1); if (s.fix > 0.6) { const q = phase(s.fix, 0.8, 1); round(add(me, go(60), q), q * DOUBT * KM, 1); }
  });
  g.line([...range(n + 1, (i) => count(s, i)), count(s, hours)], { stroke: E, width: 2.2, dash: [9, 6] });
  if (s.fix > 0.6) g.line([me, P(me, add(me, go(60)), phase(s.fix, 0.8, 1))], { stroke: E, width: 2.2, dash: [9, 6] });
  if (s.free > 0.5) { const c = vane(env), v = [s.cx * PULL, s.cy * PULL], l = Math.hypot(...v), d = l > 1 ? unit(v) : [0, 1], q = (a, b) => add(add(c, d, a), perp(d), b), n0 = Math.max(0, l - 24); g.with({ alpha: phase(s.free, 0.5, 1) }, () => { g.ellipse(c, 0.8 * PULL, 1.5 * PULL, { fill: look.paper, alpha: 0.8 }).ellipse(c, 0.8 * PULL, 1.5 * PULL, { stroke: look.sea, width: 1.6, dash: [3, 5] }); if (l > 6) g.poly([q(0, -5), q(n0, -5), q(n0, -16), q(l + 8, 0), q(n0, 16), q(n0, 5), q(0, 5)], { fill: look.sea, stroke: E, width: 1.3 }); g.circle(c, 7, { fill: look.brass, stroke: E, width: 1.2 }); }); }
  if (s.drift > 0.01) cord(g, look, range(Math.ceil(hours * 6) + 1, (i) => real(s, Math.min(hours, i / 6))), { thick: Math.max(3.4, 5 * g.px), alpha: clamp(s.drift * 6) });
}
const cross = (g, look, c, k = 1) => { const r = 5.4 * g.px * k; g.circle(c, 10 * g.px * k, { fill: look.paper, stroke: look.edge, width: 1.4 }).line([[add(c, [-r, -r]), add(c, [r, r])], [add(c, [r, -r]), add(c, [-r, r])]], { stroke: look.edge, width: 2 }); };
/** The mark for every hour. The ones under the round of sea are covered by it. */
function marks(g, w, look, s, env, hours, guess, me) {
  const R = SIGHT * Math.exp(s.wide), hid = (p) => dist(p, me) < R + 16 * g.px && dist(p, me) > R - 14 * g.px; // a mark half under the rim would look like a mistake
  range(Math.floor(hours + 1e-6), (i) => { const p = count(s, i + 1), c = w.p(up(p)); if (hid(p)) return; if (s.free < 0.5 || dist(p, BUOY) > 16 * g.px) cross(g, look, c); g.label(env.low && i ? `${i + 1}` : `${i + 1} h`, add(c, s.div > 0.4 && !i ? [24 * g.px, 20 * g.px] : env.tall ? [-27 * g.px, 0] : [0, -23 * g.px]), { size: 16, bold: true, halo: look.paper, alpha: dist(p, me) < R ? 0 : phase((c[0] - env.view[0]) / g.px, 24, 52) }); });
}
/** The first step on the chart: north, the angle and the distance. */
function steps(g, w, look, s) {
  const q = (p) => w.p(up(p)), a = phase(s.div, 0.78, 1);
  onMap(w, () => g.wedge([0, 0], 44 * a, -Math.PI / 2, rad(-30), { fill: look.straw, stroke: look.edge, width: 1.1 }).line([[0, 0], [0, -62 * a]], { stroke: look.edge, width: 1.6 })); w.done();
  g.label("N", add(q([0, -62]), [0, -13 * g.px]), { size: 20, bold: true, alpha: a }).label("60°", q(polar(27, rad(-60))), { size: 20, bold: true, alpha: a }).label("9 km", add(P(q([0, 0]), q(FIRST), 0.66), [8 * g.px, 26 * g.px]), { size: 20, bold: true, halo: look.paper, alpha: a });
}
/** What stands on top of the sea and the chart: the distance from the mark, the buoy, the next step. */
function over(g, w, look, s, env, hours, guess, me) {
  const q = (p, z = 0) => w.p(up(p, z)), away = dist(me, BUOY), front = away >= SIGHT || q(BUOY, s.slab)[1] >= q(me, s.slab)[1];
  if (s.free > 0.5) { const A = q(me), B = q(BUOY), u = unit(sub(B, A)), k = phase(s.free, 0.5, 1) * phase(hours, 5.6, 6); if (away > SIGHT) g.line([add(A, u, SIGHT), B], { stroke: look.edge, width: 1.6, dash: [2, 5], alpha: k }).label(`${Math.round(away / KM)} km away`, add(B, env.tall ? [0, -30 * g.px] : env.low ? [8 * g.px, 30 * g.px] : [22 * g.px, 0]), { size: env.low ? 14 : 17, bold: true, anchor: env.tall || env.low ? "middle" : "start", halo: look.paper, alpha: k }); else g.label("In sight", add(A, [0, (A[1] > B[1] ? 1 : -1) * SIGHT * 0.72]), { size: 19, bold: true, color: look.paper, alpha: k }); const v = [s.cx, s.cy], m = Math.hypot(...v) || 1; g.label("current", add(q(add(vane(env), [-v[0] / m, -v[1] / m], 6)), [0, (q(vane(env))[1] > q(add(vane(env), v, PULL))[1] ? 26 : -22) * g.px]), { size: 16, bold: true, halo: look.paper, alpha: phase(s.free, 0.5, 1) }); }
  if (s.flow > 0.3 && s.free < 0.5) { const A = q(guess), B = q(me), n = perp(unit(sub(B, A))), k = phase(s.flow, 0.5, 1); g.line([A, B], { stroke: look.edge, width: 1.6, dash: [2, 5], alpha: k }).label(`${Math.round(dist(guess, me) / KM)} km`, add(P(A, B, 0.17), n, (n[0] > 0 ? 1 : -1) * 36 * g.px), { size: 20, bold: true, halo: look.paper, alpha: k }); }
  if (s.fix > 0.6) { const k = phase(s.fix, 0.8, 1), old = q(count(s, 7)), c = q(add(me, go(60))); g.with({ alpha: k }, () => { cross(g, look, c); g.label("8 h", add(c, env.tall ? [-27 * g.px, 0] : [0, -23 * g.px]), { size: 16, bold: true, halo: look.paper }); }); }
  if (front) buoy(w, look, { at: BUOY, z: away < SIGHT ? s.slab : 0, h: s.L * 0.6, t: env.t }), w.done();
}
