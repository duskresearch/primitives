// One lamp and one balance. The lamp is worked out in _lava-lamp.mjs: a single warmth decides the wax's weight, size, color and speed,
// so the balance beside the lamp can never disagree with the blob in it. Height 0 is the glass floor, and the page's y runs the other way.
import { TAU, clamp, lerp, part, phase, polar, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { H, PLAY, WIRE, cold, fate, girth, glass, lean, low, moment, outcome, round as lap, run, shape, told, waterAt } from "./_lava-lamp.mjs";
import { round, turned } from "./parts.mjs";

const AMBER = "#ffc45c", SHELF = 172, RING = 108, SWING = 1.08; // AMBER: the light of the bulb, the one color this field doesn't have
const reach = (tall) => (tall ? { x: 252, arm: 70, r: 35, hang: 82 } : { x: 330, arm: 98, r: 44, hang: 96 }), BEAM = -336;
const dialAt = (u) => lerp(-SWING, SWING, u), knob = (u) => [RING * Math.sin(dialAt(u)), 148 + 5 * Math.cos(dialAt(u))];
const HOME = 37.42; // the moment at which step 10 arrives, and from which the lamp runs by itself
// Seconds on the lamp's clock for each step of the story. The climb to the top is spread out, so the picture can keep up with the blob
const CLOCK = [[0, 0], [2, 0], [3, 11.4], [4, 13.95], [5, 17.3], [6, 18.97], [6.3, 19.22], [6.62, 19.62], [7, 24.2], [8, 27.6], [9, 30.68], [10, HOME]];
const clock = (k) => { const i = Math.max(1, CLOCK.findIndex(([a], n) => a > k || n === CLOCK.length - 1)), [a, p] = CLOCK[i - 1], [b, q] = CLOCK[i]; return lerp(p, q, part(k, a, b)); };
const WHOLE = { frame: [-124, -606, 580, 794], tall: [-114, -616, 480, 806] };

export default {
  ask: "Why does the blob in a lava lamp rise, sink and rise again?",
  live: true, still: 1,
  opening: { step: 0, u: PLAY, run: 0, bal: 0, was: 0, slip: 0 },
  ...WHOLE,
  title: { set: { step: 5.79 }, frame: [-128, -392, 256, 440], tall: [-112, -420, 224, 452], room: [0.44, 0, 1, 1], at: "l" },
  beats: [
    { say: "The lamp has been off all night, and its wax lies at the bottom. Candle wax would float, but a cup of this wax is heavier than a cup of water.", at: "l", frame: [-124, -606, 248, 794], tall: [-124, -616, 248, 806] },
    { say: "Fill two glass balls of the same size, one with this wax and one with water, and the wax side hangs lower. The drawing makes the difference look bigger.", at: "r", set: { bal: 1 }, frame: [150, -420, 340, 320], tall: [126, -430, 252, 350] },
    { say: "A bulb comes on under the glass. The wax melts and swells, though less than you see here.", at: "l", set: { bal: 1, step: 3, was: 1 }, frame: [-104, -112, 208, 206], tall: [-100, -128, 200, 226] },
    { say: "Swelling adds no weight, but less of the swollen wax fits in the ball. So the two sides are almost even.", at: "r", set: { bal: 1, step: 4 }, frame: [-104, -400, 580, 440], tall: [-104, -500, 470, 590] },
    { say: "Now the ball of water is heavier.", size: "l", at: "l", set: { bal: 1, step: 5 }, frame: [-116, -424, 590, 500], tall: [-104, -520, 470, 640] },
    { say: "Water slides in underneath and pushes the wax up. The neck stretches, thins and lets go.", at: "r", set: { step: 6, slip: 1 }, frame: [-96, -330, 192, 312], tall: [-92, -346, 184, 338] },
    { say: "The top of the lamp is far from the bulb. Up here the wax gives its heat to the cooler water, and shrinks.", at: "l", set: { step: 7, was: 2 }, frame: [-92, -560, 184, 196], tall: [-88, -566, 176, 246] },
    { say: "A little cooling is enough. The ball of wax is the heavier one again, and the blob sinks.", at: "r", set: { bal: 1, step: 8 }, ...WHOLE },
    { say: "The blob lands on a coil of wire. The wire helps it join the wax below, and there it warms up again.", at: "l", set: { bal: 1, step: 9 }, frame: [-90, -128, 180, 156], tall: [-86, -146, 172, 192] },
    { say: "Ball for ball, this wax weighs almost the same as water. It keeps going up and down while the bottom is warm enough to make it lighter and the top cool enough to make it heavier.", at: "r", set: { bal: 1, step: 10, run: 1 }, ...WHOLE },
  ],
  play: { say: "Turn the brass ring to dim the bulb, until the wax never leaves the bottom. Then turn it up, until the wax never comes back down.", at: "r", set: { u: PLAY } },
  handles: [{ key: "u", min: 0, max: 1, label: "Brightness of the bulb", from: 11, at: (s) => knob(s.u),
    value: (s) => `${s.u > 0 ? `The bulb is at ${Math.max(1, Math.round(100 * s.u))} percent` : "The bulb is off"}. At this setting the wax ${{ "stays down": low(s.u) < 38 ? "ends up hard at the bottom" : "ends up soft at the bottom and stays there", "goes round": "keeps rising and sinking back to the bottom", "turns back": "sinks only part of the way, then rises again", "stays up": "ends up near the top and stays there" }[fate(s.u)]}` }],
  thumb: 0, strip: [1, 5, 8, 9],
  draw(g, s, env) {
    const { look } = env, { z, u } = lamp(s, env), lit = smooth(part(u, 0, 0.5)) * 0.8 + 0.2 * u, t = env.t ?? 0, V = env.view, sh = shape(z);
    const x = (h) => { const [a] = sh.ab, free = clamp((glass(clamp(h, 0, H)) - a - 3) / 14); return 6 * free * Math.sin(h / 120 + 0.42 * t) * smooth(part(h, 78, 230)); };
    shelf(g, look, V, lit, u);
    light(g, [0, -20], 330, mix(look.dye, AMBER, 0.45), 0.13 * lit * (0.6 + 0.4 * u) * smooth(part(Math.max(V[2] - V[0], V[3] - V[1]), 380, 640))); // light in the room. Close up the page stays plain behind the words
    if (V[3] > -20) base(g, look, u, lit, env);
    vessel(g, look, z, lit, u, "back"); wire(g, look, lit, sh, false); wax(g, look, z, sh, x, lit); wire(g, look, lit, sh, true);
    if (s.was > 0) before(g, look, z, s.was, x);
    if (s.slip > 0) slip(g, look, z, sh, s.slip, x);
    vessel(g, look, z, lit, u, "front");
    if (s.bal > 0 && V[2] > 150) balance(g, look, z, reach(env.tall), s.bal, lit, V);
  },
  notes: {
    answer: "Fill one cup with the wax from a lava lamp and another with water. They weigh almost the same. When the bulb warms the wax, it swells. A cup of it now weighs less than a cup of water, so it rises. At the cool top it shrinks, and sinks again.",
    meet: [
      ["A stove in a pub", "Edward Craven Walker saw a homemade egg timer there, a cocktail shaker bubbling away on the stove. It gave him the idea for the lamp he brought out in 1963."],
      ["A wall in San Francisco", "In the lobby of the internet company Cloudflare, a camera films a wall of about 100 lava lamps. Nobody can predict the blobs, so the pictures help to make the random numbers that keep websites secure."],
      ["The first hours", "A lava lamp usually takes between one and three hours to warm up. At first the soft wax may stand up in towers, before it is warm enough to flow."],
      ["Galileo thermometers", "Glass balls float in a tall tube of liquid. There the liquid does the swelling. On a warm day a cup of it weighs less, and the balls sink one after another."],
    ],
    number: ["1 gram", "About how much less a liter of one melted paraffin wax weighs for every degree Celsius it is warmed, in [a study from 2023](https://www.mdpi.com/2075-5309/13/4/877). A liter of water that warm loses about half a gram.", "Paraffin waxes measured at different temperatures"],
    about: { name: "Lava lamp", wiki: "https://en.wikipedia.org/wiki/Lava_lamp" }, see: ["water/buoyancy", "cooking/convection", "chemistry/melting", "cooking/emulsion"],
  },
};

// ---- the state of the lamp. Every picture of the story is a moment on one tape, chosen by the scroll alone. When the move to step 10 is over the tape plays on by itself,
// round after round. On the last screen the ring can take the lamp off the tape, and then it is worked out as it goes.
// Whoever scrolls back sees the lamp catch up along the tape, or run on fast until it is back on it, so it never shows a mixture of two lamps.
const going = new WeakMap(), PACE = 1.25;
export function lamp(s, env) {
  const now = clock(s.step), over = s.run >= 1, u0 = PLAY * smooth(part(now, 0, 3)), here = () => (going.delete(env.ctx), { z: told(now), u: u0 }); let m = going.get(env.ctx);
  if (!over && (!m || env.still || !m.ran)) return here();
  if (!m || (env.still && !env.hands)) going.set(env.ctx, (m = { T: HOME, z: null, t: env.t, u: PLAY, ran: false }));
  const dt = clamp(env.t - m.t, 0, 1); m.t = env.t; m.ran ||= dt > 0; if (!over && !env.hands && !dt) return here(); // a page that is paused has no time to catch up in: the story is there at once
  if (env.hands) {
    m.z ??= told(m.T); if (dt) run(m.z, s.u, dt * PACE); else if (Math.abs(s.u - m.u) > 1e-6) { m.z = outcome(s.u); m.ran = true; }
  } else if (m.z) {
    if (dt || !over) for (let i = 0; i < (over ? 1 : 16) && m.z; i++) { run(m.z, s.u, dt * PACE); const [T, off] = moment(m.z); if (off < 1 && Math.abs(s.u - PLAY) < 1e-3) { m.T = T; m.z = null; } }
  } else if (over) { m.T += dt * PACE; if (m.T > HOME + lap()) m.T -= lap(); }
  else {
    const back = now - m.T, on = back + lap(), way = now > 19.5 && Math.abs(on) < Math.abs(back) ? on : back, go = way * (1 - Math.exp(-9 * dt)); // the shorter way round
    if (Math.abs(way) < 0.02) return here(); m.T += Math.abs(go) > 0.02 ? clamp(go, -0.5, 0.5) : way;
  }
  m.u = s.u; return { z: m.z ?? told(m.T), u: over || env.hands ? s.u : u0 };
}

// ---- colors, all from the warmth
const tone = (look, t) => ramp([shade(look.dye, -0.32), shade(look.dye, -0.26), look.dye, mix(look.dye, AMBER, 0.5)], part(t, 34, 53));
const seen = (look, c, light) => mix(mix(shade(c, -0.6), shade(look.dye, -0.55), 0.6), c, light);
const fall = (h, lit) => lerp(0.62, 0.52 + 0.48 * Math.exp(-Math.max(0, h) / 230), lit); // how much of the bulb's light gets that high
const waterTone = (look, warm, lit, h) => { const day = mix(look.deep, look.ground, 0.42), cool = mix(look.deep, look.ground, 0.12), hot = mix(look.water, look.deep, 0.12); return mix(day, mix(cool, hot, clamp((warm - 37) / 21) ** 1.15), lit * (0.62 + 0.38 * Math.exp(-h / 260))); };

// ---- drawings
const light = (g, c, r, color, k) => k > 0.004 && g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(color, k)], [0.35, alpha(color, k * 0.42)], [0.7, alpha(color, k * 0.1)], [1, alpha(color, 0)]]) }); // like g.glow, for the large ones: many times faster
function wax(g, look, z, sh, x, lit) {
  const [a, b] = sh.ab, rings = sh.rings.map((r) => [...r.map(([w, h]) => [x(h) + w, -h]), ...[...r].reverse().map(([w, h]) => [x(h) - w, -h])]), top = Math.max(z.h + b, sh.level) + 1, foot = z.h - b, cx = x(z.h), out = smooth(part(z.h + b - sh.level, 6, 60));
  const P = tone(look, z.pool), T = tone(look, z.t), F = (h) => fall(h, lit), under = seen(look, mix(T, AMBER, 0.3 * lit), F(foot)), near = out * (1 - smooth(part(foot - sh.level, 5, 60))); // near: the blob sits on the pool, so no dark skin lies between them
  const stops = [[0, mix(P, AMBER, 0.75 * lit)], [Math.min(sh.level, top) * 0.8, mix(seen(look, P, F(sh.level)), under, 0.85 * near)], [Math.max(sh.level, (sh.level + foot) / 2), mix(seen(look, mix(P, T, 0.5), F(foot) * 0.94), under, near)], [foot + b * 0.2, under], [z.h + b * 0.1, seen(look, T, F(z.h) * 0.98)], [z.h + b * 0.95, seen(look, shade(T, -0.22), F(z.h) * 0.92)]];
  let last = 0; const paint = g.linear([0, 0], [0, -top], stops.map(([h, c]) => [(last = clamp(h / top, last, 1)), c]));
  g.poly(rings, { fill: paint });
  g.with({ clip: rings }, () => {
    for (const ring of sh.rings) turnedAway(g, look, ring, x);
    g.glow([cx, -(z.h - b * 0.55)], a * 1.15, AMBER, 0.85 * lit * F(foot) * out); g.with({ scale: [1, 0.4] }, () => light(g, [0, 6], 92, AMBER, 0.8 * lit));
    g.with({ at: [0, -1.5 - g.px] }, () => g.poly(rings, { stroke: g.linear([0, -Math.max(foot, 0)], [0, -Math.max(z.h + b * 0.2, 12)], [[0, alpha(AMBER, 0.95 * lit * F(foot))], [1, alpha(AMBER, 0)]]), thick: 2 })); // and their underside is lit
    g.with({ at: [cx - a * 0.4, -(z.h + b * 0.5)], rot: -0.66, scale: [1, 0.42] }, () => g.circle([0, 0], a * 0.36, { fill: g.radial([0, 0], a * 0.36, [[0, alpha(look.foam, 0.62 * out)], [0.55, alpha(look.foam, 0.3 * out)], [1, alpha(look.foam, 0)]]) }));
  });
  g.poly(rings, { stroke: mix(shade(T, -0.6), look.edge, 0.35), width: 1.3 });
}
/** The wax is round, so its sides turn away from the eye. Row by row, each point is as dark as it is turned. Rows start on whole pixels, so no seams show. */
function turnedAway(g, look, ring, x) {
  const V = g.env.view, S = 2 * g.px, dark = shade(look.dye, -0.72), y0 = Math.max(-ring.at(-1)[1], V[1]), y1 = Math.min(-ring[0][1], V[3]); let i = ring.length - 1;
  for (let y = V[1] + Math.floor((y0 - V[1]) / S) * S; y < y1; y += S) {
    const h = -(y + S / 2); while (i > 1 && ring[i - 1][1] > h) i--; const [p, a] = ring[i - 1], [q, b] = ring[i], w = lerp(p, q, part(h, a, b)); if (w < 0.4) continue;
    let m = i - 1, n = i; while (m > 0 && ring[m][1] > h - 2.5) m--; while (n < ring.length - 1 && ring[n][1] < h + 2.5) n++; const lo = ring[m], hi = ring[n], slope = (hi[0] - lo[0]) / Math.max(hi[1] - lo[1], 1e-3), flat = 1 / Math.hypot(1, Math.min(0.9, Math.abs(slope))), c = x(h);
    g.rect(c - w - 1, y, 2 * w + 2, S, { fill: g.linear([c - w, 0], [c + w, 0], [-1, -0.97, -0.88, -0.7, -0.4, 0, 0.4, 0.7, 0.88, 0.97, 1].map((k) => [(k + 1) / 2, alpha(dark, 0.84 * (1 - flat * Math.sqrt(1 - k * k)) ** 1.15)])) });
  }
}
/** Where the outline was: before the bulb came on (1), and when the blob arrived at the top (2). */
function before(g, look, z, k, x) {
  const o = { stroke: look.foam, width: 1.7, dash: [7, 6] }, one = clamp(1 - Math.abs(k - 1)), two = clamp(k - 1) * smooth(part(z.h, 420, 452)), L = shape(cold()).rings[0].filter(([, h]) => h > 16);
  if (one > 0) g.line([...L.map(([w, h]) => [w, -h]), ...[...L].reverse().map(([w, h]) => [-w, -h])], { ...o, alpha: one * 0.85 });
  if (two > 0) { const [a, b] = girth({ ...z, t: 50.6 }), c = z.h + girth(z)[1] - b; g.line(range(73, (i) => [x(z.h) + Math.min(a, glass(c) - 2) * Math.cos((i / 72) * TAU), -c + b * Math.sin((i / 72) * TAU)]), { ...o, alpha: two * 0.85 }); }
}
/** Water on its way down the sides, in under the blob and up against it. The arrows are as long as the push is strong. */
function slip(g, look, z, sh, k, x) {
  k *= 1 - smooth(part(z.h, 320, 385)); const p = clamp(lean(z) / 0.27), foot = z.h - sh.ab[1], c = x(foot);
  for (const e of [-1, 1]) { const pts = through([[c + e * 67, -(foot + 62)], [c + e * 67, -(foot + 22)], [c + e * 60, -(foot - 12)], [c + e * 49, -(foot - 23)], [c + e * 40, -(foot - 13)], [c + e * 38, -(foot - 1)]], 24), n = Math.max(6, Math.round(pts.length * p)), way = pts.slice(0, n), tip = way.at(-1), dir = Math.atan2(tip[1] - way.at(-4)[1], tip[0] - way.at(-4)[0]);
    g.with({ alpha: 0.9 * k * smooth(part(p, 0.2, 0.6)) }, () => g.line(way, { stroke: g.linear(way[0], tip, [[0, alpha(look.foam, 0)], [0.35, look.foam], [1, look.foam]]), thick: 1.5, cap: "butt" }).poly([polar(5.5, dir, tip), polar(4.2, dir + 2.35, tip), polar(1.2, dir + Math.PI, tip), polar(4.2, dir - 2.35, tip)], { fill: look.foam })); }
}
const INNER = range(72, (i) => { const h = (i / 71) ** 2 * H; return [glass(h), -h]; }), INSIDE = [...INNER, [glass(H + 16), -H - 16]], OUTER = [...range(12, (i) => { const a = (i / 11) * (Math.PI / 2); return [73 + 19.5 * Math.sin(a), 8 - 25 * (1 - Math.cos(a))]; }), ...range(48, (i) => { const h = 18 + (i / 47) * 498; return [glass(h) + 5 - 0.1 * (h < 30), -h]; })], both = (p) => [...p, ...[...p].reverse().map(([a, b]) => [-a, b])];
function vessel(g, look, z, lit, u, which) {
  if (which === "back") {
    g.poly(both(OUTER), { fill: alpha(mix(look.ground, look.water, 0.16), 1) });
    g.poly(both(INNER), { fill: g.linear([0, 0], [0, -H], range(11, (i) => [i / 10, waterTone(look, waterAt(z, (i / 10) * H), lit, (i / 10) * H)])) });
    g.with({ clip: both(INNER) }, () => {
      g.rect(-95, -H, 190, H, { fill: g.linear([-92, 0], [92, 0], [[0, alpha(look.edge, 0.5)], [0.16, alpha(look.edge, 0.16)], [0.4, alpha(look.edge, 0)], [0.66, alpha(look.edge, 0.04)], [0.88, alpha(look.edge, 0.24)], [1, alpha(look.edge, 0.55)]]) });
      light(g, [0, -4], 146, mix(AMBER, look.foam, 0.72), 0.66 * lit);
    });
    return g.ellipse([0, -H], glass(H) - 0.5, 4.5, { fill: mix(waterTone(look, z.hi, lit, H), look.foam, 0.42) });
  }
  // light along the glass: a tall window on the left, a thin edge on the right
  const strip = (a, b, off, w, n = 40) => { const side = range(n, (i) => { const h = lerp(a, b, i / (n - 1)); return [-glass(h) + off, -h]; }); const half = (i) => (w / 2) * Math.sin((Math.PI * i) / (n - 1)) ** 0.5; return [...side.map(([p, q], i) => [p + w / 2 - half(i), q]), ...side.map(([p, q], i) => [p + w / 2 + half(i), q]).reverse()]; };
  const day = 1 - lit; g.poly([strip(232, 462, 12, 9), strip(92, 214, 12, 11)], { fill: look.foam, alpha: 0.2 + 0.26 * day });
  g.poly(strip(110, 440, 6, 3).map(([p, q]) => [-p, q]), { fill: look.foam, alpha: 0.2 });
  const wall = [both(OUTER), both(INSIDE)]; g.poly(wall, { fill: alpha(mix(look.water, look.foam, 0.3), 0.55), rule: "evenodd" });
  g.with({ clip: [[-90, -2], [90, -2], [90, 12], [-90, 12]] }, () => g.poly(wall, { fill: g.radial([0, 4], 96, [[0, alpha(mix(AMBER, look.foam, 0.5), 0.95 * lit)], [0.6, alpha(mix(AMBER, look.foam, 0.2), 0.7 * lit)], [1, alpha(AMBER, 0.1 * lit)]]), rule: "evenodd" }));
  for (const e of [-1, 1]) g.line(OUTER.slice(9).map(([a, b]) => [e * (a - 1.6), b]), { stroke: mix(look.water, look.foam, 0.8), thick: 1.3, alpha: e < 0 ? 0.95 : 0.6 });
  g.line([OUTER, INSIDE].flatMap((l) => [l, l.map(([a, b]) => [-a, b])]), { stroke: look.edge, width: 1.25 }).line([[OUTER[0], [-OUTER[0][0], OUTER[0][1]]], [INSIDE[0], [-INSIDE[0][0], INSIDE[0][1]]]], { stroke: look.edge, width: 1.25 });
  // the cap
  turned(g, look, [[73, -507], [74.5, -510], [74.5, -515], [73, -518], [70, -521], [68.5, -527], [47, -588], [43, -597], [33, -602]], look.brass);
}
/** A spring bent into a ring, on the glass floor. Its far half is painted before the wax. The near half comes after it: whole where it runs through water, faint where it runs through wax. */
function wire(g, look, lit, sh, near) {
  const { ring, x: rx, y: ry, h: mid } = WIRE, W = 23, N = 460, C = mix(look.iron, AMBER, 0.3 * lit), at = (a) => { const r = ring + rx * Math.cos(a * W), h = mid + ry * Math.sin(a * W); return { p: [r * Math.cos(a), -h + 0.08 * r * Math.sin(a)], in: sh.wide(h) > r }; };
  const half = (from) => range(N + 1, (i) => at(from + (i / N) * Math.PI)), draw = (l, c) => g.line(l, { stroke: look.edge, thick: 1.8 + 1.3 * g.px, cap: "butt" }).line(l, { stroke: shade(C, c), thick: 1.8, cap: "butt" }).line(l.map((p) => p.map(([a, b]) => [a - 0.3, b - 0.35])), { stroke: shade(C, 0.6 + c), thick: 0.6, cap: "butt" });
  if (!near) return draw([half(Math.PI).map((q) => q.p)], -0.42);
  const runs = { true: [], false: [] }; let last = null; for (const q of half(0)) { if (last?.in !== q.in) runs[q.in].push(last ? [last.p] : []); runs[q.in].at(-1).push(q.p); last = q; }
  if (runs.true.length) g.line(runs.true, { stroke: mix(shade(look.dye, -0.62), C, 0.12), thick: 2, alpha: 0.42, cap: "butt" }); if (runs.false.length) draw(runs.false, 0);
}
/** The brass foot, cut open to show the bulb. Its ring turns, and dims the light. */
function base(g, look, u, lit, env) {
  const B = look.brass, y0 = 3, cut = [[-75, 10], [75, 10], [61, 56], [52, 86], [47, 95], [38, 99], [-38, 99], [-47, 95], [-52, 86], [-61, 56]], b = [0, 48];
  turned(g, look, [[86, y0], [88, 7], [86, 14], [60, 90], [61, 102], [84, 126], [102, 137], [RING - 1, 138], [RING, 141], [RING, 159], [RING - 1, 162], [112, 162.6], [116, 164], [116, SHELF]], B);
  g.poly(cut, { fill: g.radial(b, 92, [[0, mix(look.edge, mix(AMBER, look.dye, 0.2), 0.9 * lit)], [0.5, mix(look.edge, mix(AMBER, look.dye, 0.45), 0.5 * lit)], [1, mix(look.edge, shade(B, -0.5), 0.25 + 0.3 * lit)]]), stroke: look.edge, width: 1.3 });
  g.with({ clip: cut }, () => {
    g.glow(b, 84, AMBER, 0.8 * lit);
    g.rect(-13, 78, 26, 22, { fill: round(g, [-13, 0], [13, 0], look.porcelain), stroke: look.edge, width: 1 }).line(range(4, (i) => [[-13, 82 + i * 4.4], [13, 80 + i * 4.4]]), { stroke: look.edge, width: 0.9, alpha: 0.5 });
    const bulb = [...range(33, (i) => polar(22, Math.PI - 0.72 + ((i / 32) * (TAU / 2 + 1.44)), b)), [12, 78], [-12, 78]];
    g.poly(bulb, { fill: g.radial(b, 34, [[0, mix(mix(look.iron, look.ground, 0.4), "#fff3d6", lit)], [0.55, mix(mix(look.iron, look.ground, 0.55), mix(AMBER, "#fff3d6", 0.5), lit)], [1, mix(mix(look.iron, look.ground, 0.3), AMBER, lit)]]), stroke: mix(look.foam, look.edge, 0.4 - 0.3 * lit), width: 1.3 });
    g.line([[[-4, 77], [-8, 48]], [[4, 77], [8, 48]]], { stroke: look.edge, width: 1, alpha: 0.7 }).line(range(41, (i) => [-8 + (i / 40) * 16, 47 + 2.4 * Math.sin((i / 40) * TAU * 6)]), { stroke: mix(shade(look.brass, -0.3), "#fff8e8", lit), width: 1.6 }).ellipse([-8, 38], 3, 7, { fill: look.foam, alpha: 0.55 }, 0.6);
  });
  g.line([...cut.slice(6), cut[0]], { stroke: shade(B, 0.5), thick: 1.8 }).line(cut.slice(1, 7), { stroke: shade(B, 0.25), thick: 1.4 });
  // the ring: its knurling and its mark turn together. Under it a wedge is engraved, thin for dim and thick for bright
  const turn = dialAt(u), at = (a, y) => [RING * Math.sin(a), y + 4 * Math.cos(a) - 2];
  g.line(range(60, (i) => ((i + 0.5) * TAU) / 60 + turn).map((a) => Math.atan2(Math.sin(a), Math.cos(a))).filter((a) => Math.abs(a) < 1.45).map((a) => [at(a, 142), at(a, 157)]), { stroke: shade(B, -0.55), width: 1, alpha: 0.65 });
  g.poly([...range(21, (i) => at(lerp(-SWING, SWING, i / 20), 169.6 - 5.4 * (i / 20))), ...range(21, (i) => at(lerp(SWING, -SWING, i / 20), 170.2))], { fill: shade(B, -0.66) });
  g.poly([at(turn - 0.045, 140), at(turn + 0.045, 140), at(turn + 0.045, 159), at(turn - 0.045, 159)], { fill: look.porcelain, stroke: look.edge, width: 1.1 });
}
/** The shelf the lamp stands on, with its light on the wood. */
function shelf(g, look, V, lit, u) {
  if (V[3] < SHELF - 4) return; const W = mix(look.timber, look.ground, 0.5), x0 = V[0] - 10, x1 = V[2] + 10;
  g.rect(x0, SHELF, x1 - x0, 15, { fill: g.linear([-420, 0], [420, 0], [[0, shade(W, -0.3)], [0.5, mix(W, AMBER, 0.34 * lit)], [1, shade(W, -0.3)]]) }).rect(x0, SHELF + 15, x1 - x0, 30, { fill: g.linear([0, SHELF + 15], [0, SHELF + 45], [[0, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0)]]) });
  g.line([[x0, SHELF], [x1, SHELF]], { stroke: mix(W, look.foam, 0.35), width: 1.3 }).line([[x0, SHELF + 15], [x1, SHELF + 15]], { stroke: look.edge, width: 1.3 }).line(range(3, (j) => range(61, (i) => { const x = lerp(x0, x1, i / 60); return [x, SHELF + 4.5 + j * 3.6 + 0.8 * Math.sin(x * 0.013 + j * 2.1)]; })), { stroke: look.edge, width: 0.9, alpha: 0.3 });
  g.ellipse([0, SHELF + 1.5], 132, 3, { fill: look.edge, alpha: 0.65 });
}
/** Two balls of the same size on a hanging beam: wax as warm as the blob, and water as warm as the water beside it. */
function balance(g, look, z, { x, arm, r, hang }, k, lit, V) {
  const a = lean(z), up = -(1 - smooth(k)) * 760, Y = BEAM + up, B = look.brass, ends = [-1, 1].map((e) => [x + e * arm * Math.cos(a), Y + e * arm * Math.sin(a)]), glow = fall(160, lit);
  g.line([[x, V[1] - 20], [x, Y - 66]], { stroke: look.edge, thick: 3.4 }).line([[x, V[1] - 20], [x, Y - 66]], { stroke: B, thick: 2 });
  g.line([[x - 15, Y + 6], [x - 15, Y - 52], [x, Y - 66], [x + 15, Y - 52], [x + 15, Y + 6]], { stroke: look.edge, thick: 5 }).line([[x - 15, Y + 6], [x - 15, Y - 52], [x, Y - 66], [x + 15, Y - 52], [x + 15, Y + 6]], { stroke: shade(B, 0.1), thick: 3 });
  g.with({ at: [x, Y], rot: a }, () => {
    g.poly([[-1.6, 0], [0, -55], [1.6, 0]], { fill: look.porcelain, stroke: look.edge, width: 0.9 });
    g.poly([[-arm - 5, -2.4], [-14, -6.5], [14, -6.5], [arm + 5, -2.4], [arm + 5, 2.4], [14, 5], [-14, 5], [-arm - 5, 2.4]], { fill: g.linear([0, -7], [0, 5], [[0, shade(B, 0.2)], [0.25, shade(B, 0.6)], [0.5, B], [1, shade(B, -0.42)]]), stroke: look.edge, width: 1.3 });
    g.circle([0, 0], 5.5, { fill: g.radial([0, 0], 6, [[0, shade(B, 0.6)], [0.7, B], [1, shade(B, -0.4)]], [-2, -2]), stroke: look.edge, width: 1.1 });
  });
  g.line([[x - 2.5, Y - 56], [x, Y - 51], [x + 2.5, Y - 56]], { stroke: look.foam, width: 1.2, alpha: 0.8 });
  for (const [i, e] of ends.entries()) {
    const c = [e[0], e[1] + hang + r * 0.92], w = i === 0, C = w ? seen(look, tone(look, z.t), Math.max(glow, 0.8)) : mix(waterTone(look, z.at, lit, 60), look.water, 0.5), neck = c[1] - r;
    g.line([[e[0], e[1] + 1], [e[0], neck - 9]], { stroke: mix(look.foam, look.ground, 0.25), thick: 1.3 }).circle([e[0], e[1] + 1], 2.6, { fill: shade(B, 0.4), stroke: look.edge, width: 1 });
    g.circle(c, r, { fill: g.radial([c[0], c[1]], r, [[0, mix(C, w ? AMBER : look.foam, w ? 0.22 * lit : 0.26)], [0.6, C], [1, shade(C, -0.38)]], [c[0] - r * 0.1, c[1] + r * 0.35]) });
    g.ellipse([c[0] - r * 0.4, c[1] - r * 0.46], r * 0.25, r * 0.13, { fill: look.foam, alpha: 0.62 }, -0.75).ellipse([c[0] - r * 0.7, c[1] - r * 0.08], r * 0.05, r * 0.13, { fill: look.foam, alpha: 0.4 }, 0.1).arc(c, r * 0.86, 0.25, 1.15, { stroke: look.foam, thick: r * 0.045, alpha: 0.35 });
    g.circle(c, r + 0.8, { stroke: mix(look.water, look.foam, 0.55), thick: 2 }).circle(c, r + 1.9, { stroke: look.edge, width: 1.1 });
    g.rect(c[0] - 6, neck - 9, 12, 10, { r: 1.5, fill: round(g, [c[0] - 6, 0], [c[0] + 6, 0], B), stroke: look.edge, width: 1.1 });
    g.label(w ? "wax" : "water", [c[0], c[1] + r + 9 * g.px + 11], { size: 15, color: look.ink, bold: true, halo: false });
  }
}
