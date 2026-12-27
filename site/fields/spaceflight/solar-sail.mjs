// A mirror on four arms, pushed by the light that bounces off it. The push is tiny, points straight out behind the sail, and never stops, so a tilt is enough to climb away from the Sun or fall toward it.
import { P, TAU, add, clamp, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, astronaut, craft, fly, mix, shade, stars, sun, trail } from "./parts.mjs";

const deg = Math.PI / 180, L = 141; // the sail is 20 meters along each edge, so 14.1 meters from the middle to a tip. One unit is 10 centimeters
const AU = 3000, SUN = [-AU, 0], RUN = 900, YEARS = 6, STEPS = 1080;
const MU = 4 * Math.PI ** 2, LIGHT = 0.1 / 5.93; // the full push of sunlight on this sail beside the pull of the Sun: 0.1 against 5.93 millimeters a second, every second
const dirOf = (tilt) => [Math.cos(tilt * deg), Math.sin(tilt * deg)]; // straight out behind the sail. Sunlight travels along [1, 0]

/** Six years of the path, one third of a hundredth of a year at a time. The push shrinks with distance and with tilt, and always points straight out behind the sail. */
const voyage = (tilt) => fly([1, 0], [0, Math.sqrt(MU)], ([x, y]) => { const r = Math.hypot(x, y), a = MU / (r * r), u = [x / r, y / r], c = Math.cos(tilt * deg), k = LIGHT * a * c * c, s = Math.sin(tilt * deg); return [-a * u[0] + k * (u[0] * c - u[1] * s), -a * u[1] + k * (u[1] * c + u[0] * s)]; }, { dt: YEARS / STEPS, steps: STEPS }).map((q) => [SUN[0] + q.p[0] * AU, q.p[1] * AU]);

/** Millions of kilometers from the Sun after six years. */
const farOff = (tilt) => { const p = voyage(tilt).at(-1); return Math.round((Math.hypot(p[0] - SUN[0], p[1]) / AU) * 149.6); };

/** Points on the sail: a along the long axis that lies on the page, b along the axis that comes toward you, both from -1 to 1. */
const onSail = (at, size, tilt, f) => { const n = dirOf(tilt), e = [n[1], -n[0]]; return (a, b) => { const k = size * (1 + 0.1 * b * f), q = [e[0] * a + (n[0] * f) * b, e[1] * a + (n[1] * f + 0.16 * f) * b]; return [at[0] + q[0] * k, at[1] + q[1] * k]; }; };
function sail(g, look, { at = [0, 0], size = 1, tilt = 0, f = 0.8, open = 1, ghost = 0 }) {
  const S = L * size, p = onSail(at, S, tilt, f), n = dirOf(tilt), px = g.px, fine = (S * open) / px, o = open, tips = [[1, 0], [0, 1], [-1, 0], [0, -1]], N = fine > 160 ? 12 : fine > 50 ? 7 : 3, E = mix(look.edge, look.char, 0.3);
  const glow = [[mix(look.hull, look.steel, 0.25), mix(look.steel, look.char, 0.3)], [mix(look.steel, look.char, 0.25), mix(look.char, look.sea, 0.3)], [mix(look.hull, look.steel, 0.55), mix(look.steel, look.sea, 0.35)], [mix(look.fire, look.hull, 0.45), mix(look.hull, look.steel, 0.35)]];
  // the ship itself sits in the shade behind the middle
  const b = 9 * size, e = [n[1], -n[0]], box = [add(add(at, e, b), n, b * 2.1), add(at, e, b), add(at, e, -b), add(add(at, e, -b), n, b * 2.1)];
  if (!ghost && f < 0.75) g.poly(box, { fill: g.linear(box[0], box[3], [[0, shade(look.flame, 0.1)], [1, shade(look.flame, -0.35)]]), stroke: look.edge, width: 1.2 });
  tips.forEach(([a0, b0], i) => { const [a1, b1] = tips[(i + 1) % 4], q = (r, u) => { const w = 1 - 0.13 * Math.sin(Math.PI * u) * lerp(1.7, 1, o) * r, k = r * o * w; return p(lerp(a0, a1, lerp(0.02, 0.98, u)) * k, lerp(b0, b1, lerp(0.02, 0.98, u)) * k); }, edge = (r) => range(9, (j) => q(r, j / 8)), A = q(1, 0), B = q(1, 1), [c0, c1] = glow[i];
    // the film was folded like a map, so it keeps its creases
    for (let j = 0; j < N; j++) { const r0 = 0.05 + (0.92 * j) / N, r1 = 0.05 + (0.92 * (j + 1)) / N, d = (j % 2 ? 1 : -1) * lerp(0.32, 0.07, o); g.poly([...edge(r1), ...edge(r0).reverse()], { fill: g.linear(i % 2 ? B : A, i % 2 ? A : B, [[0, shade(c0, d)], [0.45, shade(mix(c0, c1, 0.4), d)], [1, shade(c1, d)]]), stroke: ghost ? undefined : shade(mix(c0, c1, 0.5), d), width: 0.6 }); }
    if (fine > 90 && !ghost) { g.line(range(N - 1, (j) => edge(0.05 + (0.92 * (j + 1)) / N)), { stroke: E, width: 0.7, alpha: 0.5 }).line([0.2, 0.4, 0.6, 0.8].map((u) => [q(0.3, u), q(0.97, u)]), { stroke: E, width: 0.7, alpha: 0.35 * phase(f, 0.3, 0.7) }).line([0.2, 0.4, 0.6, 0.8].map((u) => [q(0.3, u + 0.006), q(0.97, u + 0.006)]), { stroke: look.hull, width: 0.7, alpha: 0.4 * phase(f, 0.3, 0.7) }); }
    g.poly([p(0, 0), ...edge(0.97)], { stroke: look.edge, width: ghost ? 1 : 1.3, join: "round" }); });
  // sunlight glinting off the film
  if (!ghost && f > 0.4 && o > 0.6) g.with({ clip: tips.flatMap(([a0, b0], i) => { const [a1, b1] = tips[(i + 1) % 4]; return range(9, (j) => { const u = j / 8, k = 0.96 * o * (1 - 0.13 * Math.sin(Math.PI * u)); return p(lerp(a0, a1, u) * k, lerp(b0, b1, u) * k); }); }), alpha: phase(f, 0.4, 0.7) * phase(o, 0.6, 1) }, () => { g.glow(p(0.34, -0.4), S * 0.5, look.fire, 0.6).glow(p(0.34, -0.4), S * 0.13, look.hull, 0.9); });
  // four arms, rolled out like tape measures
  for (const [a, c] of tips) { const u = p(0, 0), v = p(a * o * 1.01, c * o * 1.01); g.line([u, v], { stroke: look.edge, thick: 3.2 * size, cap: "round" }).line([u, v], { stroke: look.foil, thick: 1.9 * size, cap: "round" }).circle(v, 2.3 * size, { fill: g.linear(add(v, [-2 * size, -2 * size]), add(v, [2 * size, 2 * size]), [[0, shade(look.steel, 0.4)], [1, shade(look.steel, -0.4)]]), stroke: look.edge, width: 1 }); }
  if (f > 0.05) { const h = (k, d) => [[k, k], [-k, k], [-k, -k], [k, -k]].map(([a, c]) => add(p(a, c), n, -d * size * (1 - f * 0.45))), lo = h(0.062, 0), hi = h(0.062, 8); g.poly([lo[0], lo[1], hi[1], hi[0]], { fill: shade(look.flame, -0.38), stroke: look.edge, width: 1.1 }).poly([lo[1], lo[2], hi[2], hi[1]], { fill: shade(look.flame, -0.25), stroke: look.edge, width: 1.1 }).poly(hi, { fill: look.flame, stroke: look.edge, width: 1.3 }).poly(h(0.042, 8.2), { fill: mix(look.sea, look.char, 0.3), stroke: look.edge, width: 0.9 }); if (fine > 200) g.line([[h(0.042, 8.2)[0], h(0.042, 8.2)[2]], [h(0.042, 8.2)[1], h(0.042, 8.2)[3]]], { stroke: look.air, width: 0.8, alpha: 0.7 }); }
}
/** Little bursts of light that fly in, bounce off the mirror and leave. Each one gives the sail a shove on the way. */
function light(g, look, { tilt, f, t, on, span, lanes }) {
  const n = dirOf(tilt), back = [-Math.cos(2 * tilt * deg), -Math.sin(2 * tilt * deg)], p = onSail([0, 0], L, tilt, f), far = span * 1.25;
  lanes.forEach((a, i) => {
    const hit = p(a, 0.12), way = (d) => (d < 0 ? add(hit, [1, 0], d) : add(hit, back, d)), side = (d) => (d < 0 ? [0, 1] : [-back[1], back[0]]), u = (t * 0.17 + i / lanes.length) % 1, head = lerp(-far, far, u), len = span * 0.24;
    g.line([way(-far), hit], { stroke: look.fire, width: 1, alpha: 0.2 * on }).line([hit, way(far)], { stroke: look.fire, width: 1, alpha: 0.2 * on });
    const A = on * phase(u, 0, 0.12) * (1 - phase(u, 0.88, 1)), pts = range(54, (j) => { const q = j / 53, d = head - len * q, amp = span * 0.034 * Math.sin(Math.PI * q) ** 2 * Math.sin(q * 8 * TAU), s = side(d); return add(way(d), s, amp); });
    if (A > 0.01) for (const [w, k] of [[7, 0.14], [2.4, 1]]) g.line(pts, { stroke: k < 1 ? look.fire : mix(look.fire, look.hull, 0.35), width: w, alpha: A * k, join: "round", blend: "screen" });
    const kick = phase(head, 0, len * 0.6) * (1 - phase(head, len * 1.1, far * 0.8)); if (kick > 0.02) { g.glow(hit, span * 0.09, look.fire, 0.8 * kick * on); const k = span * 0.3 * Math.cos(tilt * deg) * kick; if (k / g.px > 7) g.arrow(add(hit, n, 4), add(hit, n, 4 + k), { stroke: look.edge, width: 9, head: 18, alpha: on * kick }).arrow(add(hit, n, 4), add(hit, n, 4 + k), { stroke: look.flame, width: 5.5, head: 16, alpha: on * kick }); }
  });
}
const WORLDS = [["Mercury", 0.387, 205, "steel", 34], ["Venus", 0.723, 128, "hull", 58], ["Earth", 1, -36, "sea", 62], ["Mars", 1.524, 150, "flame", 44]];

export default {
  live: true, still: 2.2,
  ask: "A ship with no engine and no fuel can fly to other planets. How does sunlight push it?",
  opening: { tilt: 0, f: 0.8, open: 1, near: 1, crew: 0, rays: 0, day: 0, push: 0, size: 1, orb: 0, go: 0, mars: 1 },
  frame: [-190, -170, 380, 340], tall: [-140, -170, 280, 340],
  title: { set: { tilt: 24 }, frame: [-128, -138, 262, 276], tall: [-138, -160, 276, 320], at: "bl", room: [0.32, -0.04, 1.02, 1.04], tallRoom: [0, 0.05, 1, 0.76] },
  beats: [
    { say: "The sail travels folded in a box. Out in space, four long arms unroll and pull it open.", set: { tilt: 12, f: 0.72, open: 0.42 }, frame: [-82, -84, 164, 168], tall: [-62, -84, 124, 168], at: "r" },
    { say: "Open, it is a mirror 20 meters (66 feet) across, wider than most houses, and many times thinner than a hair.", set: { tilt: 16, crew: 1 }, frame: [-150, -150, 324, 300], tall: [-84, -128, 246, 300], at: "l" },
    { say: "Light weighs nothing, yet every bounce gives the sail a tiny push.", size: "l", set: { tilt: 9, f: 0.2, rays: 1, near: 0 }, frame: [-136, -54, 170, 108], tall: [-80, -76, 118, 152], at: "bl" },
    { say: "The whole push is less than the weight of a paperclip. But no air slows the ship, and the Sun keeps shining. In a day the push alone adds the speed of a bicycle, in a month the speed of an airliner.", set: { tilt: 0, f: 0.24, near: 0, day: 30 }, frame: [-90, -165, 1190, 370], tall: [-112, 120, 340, 965], at: "bl" },
    { say: "Tilt the sail and the light bounces off to one side. The push swings too. It always points straight out behind the sail.", set: { tilt: 35, f: 0.24, near: 0, rays: 1, push: 1 }, frame: [-150, -150, 330, 290], tall: [-125, -165, 260, 320], at: "r" },
    { say: "The ship is already circling the Sun, as the Earth does. Pushed forward along its path, it winds outward. In six years it is almost at the path of Mars. (The ship and planets are drawn far too big.)", set: { tilt: 35, f: 0.3, near: 0, size: 7.5, orb: 1, go: 1 }, frame: [-7750, -4500, 9000, 9000], tall: [-5600, -4900, 6900, 9400], at: "r" },
    { say: "Tilted the other way, the push holds it back. The ship slows a little, drops inward, toward Mercury, and picks up speed as it falls. Light gives the push, and the sail aims it.", set: { tilt: -35, f: 0.3, near: 0, size: 6, orb: 1, go: 1, mars: 0 }, frame: [-6250, -3200, 7200, 6400], tall: [-5300, -3700, 6300, 7200], at: "l" },
  ],
  play: { say: "Swing the sail and find the tilt that carries the ship farthest from the Sun in six years. Then find the one that takes it closest.", at: "r", set: { tilt: 18, f: 0.3, near: 0, size: 8, orb: 1, go: 1, mars: 1 }, frame: [-7750, -4500, 9000, 9000], tall: [-7650, -4600, 8900, 9900] },
  handles: [{ key: "tilt", min: -90, max: 90, label: "Tilt of the sail, in degrees", from: 8, at: (s) => { const n = dirOf(s.tilt); return [n[1] * L * s.size, -n[0] * L * s.size]; }, drag: (p) => { let a = Math.atan2(p[0], -p[1]) / deg; return clamp(a, -90, 90); }, value: (s) => `${Math.abs(s.tilt) < 0.5 ? "Facing the Sun, so the light pushes it straight outward" : Math.abs(s.tilt) > 89.5 ? "Edge on to the Sun, so no light pushes it" : `Tilted ${Math.abs(Math.round(s.tilt))} degrees ${s.tilt < 0 ? "to hold the ship back" : "to push it forward"}`}. After six years it is ${farOff(s.tilt)} million kilometers from the Sun` }],
  draw(g, s, env) {
    const { look, view, t } = env, px = g.px, far = phase(s.orb, 0.15, 0.9), S = L * s.size;
    stars(g, look, { t, n: 170, seed: 5 });
    if (s.near > 0) { const c = [view[0] - 10 * px, view[1] + (view[3] - view[1]) * 0.3]; g.with({ alpha: s.near }, () => { g.glow(c, 420 * px, look.fire, 0.5).glow(c, 150 * px, look.fire, 0.8); }); }
    // ---- the Sun, the paths of four planets, and six years of the sail
    if (s.orb > 0) g.with({ alpha: far }, () => {
      for (const [, r] of WORLDS) g.circle(SUN, r * AU, { stroke: look.hull, width: r === 1 ? 1.5 : 1.1, alpha: r === 1 ? 0.55 : 0.32 * (r > 1 ? s.mars : 1) });
      sun(g, look, SUN, 210); const p = onSail([0, 0], S, s.tilt, s.f), ends = [p(0.97, 0), p(-0.97, 0)], back = [-Math.cos(2 * s.tilt * deg), -Math.sin(2 * s.tilt * deg)], c = Math.cos(s.tilt * deg);
      g.poly([[SUN[0] + 200, 0], ...ends], { fill: g.linear([SUN[0], 0], [0, 0], [[0, alpha(look.fire, 0.05)], [1, alpha(look.fire, 0.26)]]) }).poly([ends[0], ends[1], add(ends[1], back, 1500), add(ends[0], back, 1500)], { fill: g.linear([0, 0], [back[0] * 1500, back[1] * 1500], [[0, alpha(look.fire, 0.22 * c)], [1, alpha(look.fire, 0)]]) });
      const path = voyage(s.tilt), shown = path.slice(0, Math.max(2, Math.floor(phase(s.go, 0.3, 1) * STEPS) + 1)); for (const w of [15, 11, 7.5, 5]) g.line(shown, { stroke: look.flame, width: w, alpha: 0.05, blend: "screen", cap: "butt", join: "round" }); trail(g, look, shown, { width: 2.8, tail: 0.5, glow: 0 });
      for (const [name, r, a0, color, q] of WORLDS) { const seen = r > 1 ? s.mars : 1, a = r > 1 && env.tall ? 108 : a0; if (seen < 0.02) continue; const k = a * deg, at = [SUN[0] + r * AU * Math.cos(k), r * AU * Math.sin(k)], u = [-Math.cos(k), -Math.sin(k)], R = q * 1.5, tint = mix(look[color], look.steel, color === "flame" ? 0.35 : 0.1); g.circle(at, R, { fill: g.linear(add(at, u, R), add(at, u, -R), [[0, shade(tint, 0.25)], [0.5, tint], [0.75, shade(tint, -0.6)]]), stroke: look.edge, width: 1.2, alpha: seen }).label(name, [at[0] - u[0] * R, at[1] - u[1] * R + (Math.sin(k) >= 0 ? 1 : -1) * 16 * px], { size: 13, color: look.soft, halo: look.ground, alpha: seen }); }
      if (env.hands) { const e = path.at(-1), d = [e[0] - SUN[0], e[1] - SUN[1]], r = Math.hypot(...d), byShip = Math.hypot(...e) < 1500, o = byShip ? [0, -S * Math.abs(Math.cos(s.tilt * deg)) - 420] : add(e, [d[0] / r, d[1] / r], 26 * px), left = d[0] < 0; g.circle(e, 6 * px, { fill: look.fire, stroke: look.edge, width: 1.4 }); if (env.tall) g.label(`after six years: ${farOff(s.tilt)} million km`, [SUN[0], 1.524 * AU + 42 * px], { size: 15, bold: true, color: look.fire, anchor: "middle" }); else g.label(`${farOff(s.tilt)} million km`, [clamp(o[0], view[0] + (left ? 118 : 10) * px, view[2] - (left ? 10 : 118) * px), o[1]], { size: 15, bold: true, color: look.fire, anchor: left ? "end" : "start", halo: look.ground }); }
      if (s.go > 0.98) { const u = (t * 0.09) % 1, q = path[Math.floor(u * STEPS)], A = Math.min(1, u * 14, (1 - u) * 14); g.glow(q, 260, look.flame, 0.8 * A).circle(q, 52, { fill: look.fire, alpha: A }); }
    });
    // ---- thirty days: where the sail was every fifth day. On a phone the camera turns, so that sunlight comes from the top of the page
    const lean = env.tall ? 90 * phase(s.day, 0, 12) * (1 - clamp(s.orb * 5)) : 0, spun = ([x, y]) => [x * Math.cos(lean * deg) - y * Math.sin(lean * deg), x * Math.sin(lean * deg) + y * Math.cos(lean * deg)];
    if (s.day > 9) range(5, (k) => { const d = 10 + k * 5; if (env.tall ? d < 15 : (RUN * ((d + 5) ** 2 - d * d)) / 900 < 72 * px && d < 30) return; const x = RUN * (d / 30) ** 2, a = phase(s.day, d - 1.5, d); if (a > 0) g.label(`day ${d}\n${Math.round((d * 86400 * 0.0001 * 3.6) / 10) * 10} km/h`, env.tall ? [spun([x, 0])[0] + L + 12, spun([x, 0])[1] - 8 * px] : [x, L + 26], { size: 15, color: d === 30 ? look.ink : look.soft, alpha: a, anchor: env.tall ? "start" : "middle" }); });
    g.with({ rot: lean * deg }, () => {
    const at = [RUN * (s.day / 30) ** 2, 0];
    if (s.day > 0.5) range(6, (k) => { const d = k * 5; if (env.tall && d < 15) return; const x = RUN * (d / 30) ** 2, a = phase(s.day, d + 0.6, d + 3); if (a <= 0.01) return; g.with({ alpha: a * 0.5 }, () => sail(g, look, { at: [x, 0], tilt: s.tilt, f: s.f, ghost: 1 })); });
    if (s.crew > 0) craft(g, { at: [138 + 400 * (1 - s.crew), 86 + 3 * Math.sin(t * 0.3)], yaw: 34, rot: -14, pitch: 6 }, (w) => astronaut(w, { ...look }, { s: 0.18, pose: "reach" }));
    sail(g, look, { at, size: s.size, tilt: s.tilt, f: s.f, open: s.open });
    if (s.rays > 0 && far < 1) light(g, look, { tilt: s.tilt, f: s.f, t, on: s.rays * (1 - far), span: s.push > 0.5 ? 150 : 95, lanes: s.push > 0.5 ? [0.72, 0.4, -0.3, -0.62] : [0.19, -0.05, -0.27] });
    // ---- the push: straight out behind the sail, longest when the sail faces the Sun
    const n = dirOf(s.tilt), c2 = Math.cos(s.tilt * deg) ** 2, run = s.orb ? 0 : (130 * s.day) / 30, big = Math.max(95 * c2 * s.size * Math.max(s.push, far), run), away = 22 * s.size + 18 * phase(run, 0, 90); if (big / px > 9) g.arrow(add(at, n, away), add(at, n, away + big), { stroke: look.edge, width: 9, head: 17 }).arrow(add(at, n, away), add(at, n, away + big), { stroke: look.flame, width: 5.5, head: 15 });
    });
  },
  notes: {
    answer: "The sail is a huge, very thin mirror. Light has no weight, but it carries a push, and each time it bounces off the mirror it gives a tiny shove. No air slows the ship, so the shoves add up. Tilting the sail aims the push, which makes the ship climb away from the Sun or fall toward it.",
    meet: [
      ["IKAROS, 2010", "This Japanese ship was the first to sail between planets. Its square sail was 14 meters across, thinner than a hair, and it flew past Venus."],
      ["Comet tails", "The wide, dusty tail of a comet points away from the Sun because sunlight pushes the dust out."],
      ["LightSail 2", "A ship the size of a loaf of bread, paid for by the public. In 2019 it raised part of its orbit around the Earth with sunlight alone."],
      ["Every spacecraft", "Sunlight pushes on ordinary ships too. Flight teams have to count it in, or a ship bound for Mars would miss by a long way."],
    ],
    number: ["400 m/s", "How much the sail of IKAROS changed its speed in about three years, using no fuel."],
    wrong: ["A solar sail is blown along by the solar wind.", "The solar wind is a thin gas streaming from the Sun. It pushes more than a thousand times less than sunlight does."],
    about: { name: "Solar sail", wiki: "https://en.wikipedia.org/wiki/Solar_sail" }, see: ["optics/reflection", "motion/momentum", "spaceflight/orbit", "flight/tacking"],
  },
};
