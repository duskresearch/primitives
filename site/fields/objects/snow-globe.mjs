import { add, clamp, cubic, easeOut, hash, lerp, phase, polar, rad, range, solve, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cast, roundStops, shelf } from "./parts.mjs";

// A snow globe from the front, 7.5 units to the millimeter: 8 cm of liquid. Every flake is a thin disc of plastic, and its speed is worked out from
// its weight, the push of the liquid it displaces, and the drag on a disc falling flat.
const R = 300, MM = 7.5, GROUND = 150, G = 9.81, THICK = 1e-4, PLASTIC = 1300;
const FLUIDS = { air: { rho: 1.2, mu: 1.8e-5 }, water: { rho: 998, mu: 1.0e-3 }, mix: { rho: 1099, mu: 3.72e-3 } }; // mix: 40 percent glycerin by weight
/** Steady speed in units a second of a flake a meters in radius. Drag of a disc: 20.37/Re, more as it goes faster. */
const speed = (a, { rho, mu }) => { const pull = (PLASTIC - rho) * G * Math.PI * a * a * THICK, drag = (v) => { const Re = (rho * v * 2 * a) / mu; return 0.5 * rho * v * v * Math.PI * a * a * ((20.37 / Re) * (1 + 0.138 * Re ** 0.792)); }; return solve((v) => drag(Math.max(v, 1e-9)) - pull, 1e-7, 8) * 1000 * MM; };
const HOLDS = FLUIDS.mix.rho / PLASTIC; // the part of its weight that the liquid carries
// the church in the globe: the basilica of Mariazell, a tall pointed tower between two round-topped ones
const roof = (x, z) => { const ax = Math.abs(x); if (Math.abs(z) > 46) return Infinity; if (ax < 5) return -112; if (ax > 38 && ax < 92) return -34 + Math.abs(ax - 65) * 0.9; if (ax < 20) return -112 + (ax - 5) * 8; return Infinity; };
const flakes = range(250, (i) => {
  const a = hash(i, 1) * TAU, r = Math.sqrt(hash(i, 2)) * 262, x = r * Math.cos(a), z = r * Math.sin(a) * 0.96, top = -Math.sqrt(Math.max(0, 284 ** 2 - x * x - z * z)), size = lerp(0.36, 0.6, hash(i, 4)), land = Math.min(GROUND + 7 + z * -0.0 + (z / 262) * 30, roof(x, z));
  return { i, x, z, top, land, y0: lerp(top, Math.min(land, 110), hash(i, 3) ** 1.15), a: size * MM * 1.35, v: { air: speed(size / 1000, FLUIDS.air), water: speed(size / 1000, FLUIDS.water), mix: speed(size / 1000, FLUIDS.mix) } };
}).sort((p, q) => p.z - q.z);
/** Seconds until the last flake lies still. */
const settle = (k) => Math.max(...flakes.map((f) => (f.land - f.y0) / f.v[k])) + (k === "air" ? 0.07 : 0);
const vBlue = speed(0.0005, FLUIDS.mix), F = [84, -64], A = 7;
/** How far a flake has fallen T seconds after it is let go. In air it needs a moment to get going. */
const fallen = (f, fluid, T) => { if (T <= 0) return 0; const v = f.v[fluid]; if (fluid !== "air") return v * T; const g1 = G * 1000 * MM, tau = v / g1; return v * tau * Math.log(Math.cosh(T / tau)); };
// lines of flow round a disc in slow, thick liquid (the exact solution), as seen by the flake
const psi = (r, z) => { const q = r * r + z * z - 1, l = Math.sqrt((q + Math.sqrt(q * q + 4 * z * z)) / 2); return 0.5 * r * r * (1 - (2 / Math.PI) * (l / (1 + l * l) + Math.PI / 2 - Math.atan(l))); };
const FLOW = [0.5, 1.25, 2, 2.8, 3.7].map((r0) => { const k = psi(r0, 9); return range(61, (i) => { const z = -9 + i * 0.3; return [solve((r) => psi(r, z) - k, 0.001, 14), z]; }); });

function church(g, look, tint) {
  const c = (q) => mix(q, tint, 0.12), wall = c(shade(look.cream, -0.1)), dark = c(shade(look.cream, -0.3)), red = c(shade(look.ground, -0.12)), cap = c(shade(look.mint, -0.4)), snow = c(look.cream), o = { stroke: look.edge, width: 1.1 };
  const tower = (x, w, y0, y1, col) => g.rect(x - w / 2, y0, w, y1 - y0, { fill: g.linear([x - w / 2, 0], [x + w / 2, 0], [[0, shade(col, 0.16)], [0.55, col], [1, shade(col, -0.22)]]), ...o });
  const win = (x, y, w, h) => g.poly([[x - w / 2, y + h], [x - w / 2, y], ...range(7, (i) => polar(w / 2, Math.PI + (i * Math.PI) / 6, [x, y])), [x + w / 2, y + h]], { fill: c(look.night), stroke: look.edge, width: 0.7 });
  for (const m of [-1, 1]) {
    const x = m * 65; tower(x, 50, 14, GROUND + 6, red); for (const y of [40, 92]) g.rect(x - 27, y, 54, 5, { fill: wall, ...o, width: 0.8 }); win(x, 60, 12, 18); win(x, 112, 12, 20); g.circle([x, 27], 6, { fill: wall, stroke: look.edge, width: 0.8 });
    const dome = [...cubic([x - 28, 14], [x - 34, -14], [x - 8, -18], [x - 7, -30], 12), [x, -52], ...cubic([x + 7, -30], [x + 8, -18], [x + 34, -14], [x + 28, 14], 12)]; // on each side tower of the real church: a gold ball, and a cross in a ring of rays
    const gold = { stroke: c(look.brass), thick: 0.7 }, sun = [x, -59.4]; g.line([[[x, -50], [x, -66]], [[x - 1.3, -64.6], [x + 1.3, -64.6]], [[x - 1.7, -59.4], [x + 1.7, -59.4]], ...range(24, (i) => { const a = (i / 24) * TAU; return [polar(3.2, a, sun), polar(4.5, a, sun)]; })], gold).circle(sun, 2.9, gold).circle([x, -52.6], 2, { fill: g.radial([x - 0.7, -53.4], 2.6, [[0, c(shade(look.brass, 0.5))], [1, c(shade(look.brass, -0.2))]]), stroke: look.edge, width: 0.7 }); g.poly(dome, { fill: g.linear([x - 28, 0], [x + 28, 0], [[0, shade(cap, 0.25)], [0.5, cap], [1, shade(cap, -0.3)]]), ...o });
    g.poly([...cubic([x - 27, 2], [x - 28, -14], [x - 9, -18], [x - 7, -30], 10), [x, -46], ...cubic([x + 4, -30], [x + 4, -20], [x + 8, -14], [x + 12, -10], 8), ...cubic([x + 4, -8], [x - 6, -6], [x - 14, -2], [x - 27, 2], 8)], { fill: snow, stroke: look.edge, width: 0.8 });
  }
  tower(0, 42, -12, GROUND + 6, wall);
  g.poly([[-21, -12], [0, -128], [21, -12]], { fill: g.linear([-21, 0], [21, 0], [[0, shade(cap, 0.2)], [0.5, cap], [0.52, shade(cap, -0.18)], [1, shade(cap, -0.32)]]), ...o }).poly([[-19, -20], [0, -128], [5, -98], [-3, -74], [-6, -50], [-12, -34]], { fill: snow, stroke: look.edge, width: 0.7 });
  g.line([[[0, -128], [0, -146]], [[-5, -139], [5, -139]]], { stroke: c(look.brass), thick: 2.6 });
  for (const x of [-21, 21]) g.poly([[x - 4, -12], [x, -34], [x + 4, -12]], { fill: dark, stroke: look.edge, width: 0.8 });
  win(0, 14, 13, 26); win(0, 66, 11, 18); g.poly([[-15, GROUND + 6], [-15, 124], [0, 100], [15, 124], [15, GROUND + 6]], { fill: dark, ...o, width: 0.9 }).poly([[-9, GROUND + 6], [-9, 128], [0, 112], [9, 128], [9, GROUND + 6]], { fill: c(look.plum), stroke: look.edge, width: 0.8 });
}
function pine(g, look, x, y, h, tint) {
  const green = mix(shade(look.mint, -0.62), tint, 0.1), snow = mix(look.cream, tint, 0.1); g.rect(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.12, { fill: shade(look.cork, -0.5) });
  for (let i = 0; i < 4; i++) { const b = y - h * (0.08 + i * 0.21), w = h * (0.29 - i * 0.055), top = b - h * 0.34; g.poly([[x, top], [x + w, b], [x + w * 0.45, b - 3], [x, b + 3], [x - w * 0.45, b - 3], [x - w, b]], { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(green, 0.2)], [1, shade(green, -0.3)]]), stroke: look.edge, width: 1 }).poly([[x, top], [x + w * 0.24, b - h * 0.2], [x - w * 0.1, b - h * 0.15], [x - w * 0.3, b - h * 0.05], [x - w, b]], { fill: snow, stroke: look.edge, width: 0.6 }); }
}
/** A chip of plastic, seen a little from above. */
function chip(g, look, at, a, color, o = {}) {
  const top = range(8, (i) => { const q = (i / 8) * TAU + 0.3; return [Math.cos(q) * a * (0.88 + 0.16 * hash(i, 91)), Math.sin(q) * a * 0.27 * (0.88 + 0.16 * hash(i, 91))]; }), h = a * 0.2;
  g.with({ at, alpha: o.alpha, rot: o.rot ?? 0 }, () => { g.poly([...range(5, (i) => top[i]), ...range(5, (i) => add(top[4 - i], [0, h]))], { fill: g.linear([-a, 0], [a, 0], [[0, shade(color, -0.1)], [1, shade(color, -0.45)]]), stroke: look.edge, width: 1.4 }); g.poly(top, { fill: g.linear([-a, -a * 0.3], [a, a * 0.3], [[0, shade(color, 0.5)], [0.5, shade(color, 0.12)], [1, shade(color, -0.12)]]), stroke: look.edge, width: 1.4 }); });
}

export default {
  ask: "Why does the snow in a snow globe fall so slowly?",
  live: true, still: 6,
  opening: { loop: 1, T: 0, shake: 0, air: 0, zoom: 0, weigh: 0, flow: 0, trail: 0, split: 0, thin: 0 },
  frame: [-340, -330, 680, 700], tall: [-330, -340, 660, 740],
  title: { set: {}, frame: [-320, -322, 660, 712], tall: [-318, -262, 636, 720], at: "l", room: [0.45, 0, 1, 1] },
  beats: [
    { say: "Shake the globe and the snow whirls up. Then it takes its time coming down.", set: { shake: 1 }, frame: [-370, -350, 740, 740], tall: [-350, -350, 700, 740], at: "r" },
    { say: "With the liquid gone, the same snow lands in a blink.", size: "l", set: { air: 1 }, at: "r" },
    { say: "Fill it up and follow one blue flake. Its weight pulls it down. The liquid pushes up from below, and carries most of that weight.", set: { zoom: 1, weigh: 1 }, frame: [58, -90, 52, 54], tall: [60, -92, 48, 62], at: "l", flood: "water" },
    { say: "Only a small pull is left. To sink, the flake must shove liquid out of its way, and the liquid drags on it as it slides past.", set: { zoom: 1, weigh: 1, flow: 1 }, frame: [52, -91, 64, 56], tall: [56, -98, 56, 72], at: "r", flood: "water" },
    { say: "Falling faster makes more drag. Almost at once the two upward pushes match the weight, and the flake sinks at one steady speed.", set: { zoom: 1, weigh: 1, trail: 1 }, frame: [18, -182, 104, 152], tall: [36, -186, 100, 156], at: "l", flood: "water" },
    { say: "Now a wall down the middle. On the left is plain water, and its snow is already down. On the right the water is thickened with glycerin, a clear syrup. It drags harder.", set: { loop: 0, T: 3.6, split: 1 }, frame: [-340, -330, 680, 700], tall: [-330, -340, 660, 740], at: "l" },
    { say: "A flake is barely heavier than the liquid around it, and thick liquid is slow to get out of the way. So the snow drifts.", set: {}, frame: [-205, -322, 520, 470], tall: [-150, -190, 300, 390], at: "r" },
  ],
  play: { say: "Shake it with each one inside, and read the time on the base. Find the one that keeps it snowing for 15 seconds.", set: {}, frame: [-340, -330, 680, 700], tall: [-330, -270, 660, 740], at: "l" },
  buttons: [
    { name: "mix", label: "With glycerin", from: 8, lasts: 24, set: { loop: 0, air: 0, thin: 0 }, says: `The last flake lands after ${settle("mix").toFixed(0)} seconds` },
    { name: "water", label: "Plain water", from: 8, lasts: 9, set: { loop: 0, air: 0, thin: 1 }, says: `The last flake lands after ${settle("water").toFixed(1)} seconds` },
    { name: "air", label: "Only air", from: 8, lasts: 2.4, set: { loop: 0, air: 1, thin: 0 }, says: `All the snow is down in ${settle("air").toFixed(1)} seconds` },
  ],
  draw(g, s, { look, t, since, hands, view, tall, low }) {
    g.flood(look.ground);
    const pressed = hands ? ["mix", "water", "air"].map((n) => [n, since[n] ?? Infinity]).sort((a, b) => a[1] - b[1])[0] : ["mix", Infinity], going = pressed[1] < Infinity, UP = 0.7;
    // shaking: a quick rock from side to side, either by itself, when a button is pressed, or once every few seconds in air
    const beat = t % 3.2, jolt = s.air * (going ? 0 : phase(beat, 0, 0.1) * (1 - phase(beat, 0.45, 0.75))), press = going ? phase(pressed[1], 0, 0.1) * (1 - phase(pressed[1], 0.5, 0.85)) : 0, rock = s.shake * 0.8 + jolt + press, rot = rad(9 * Math.sin(t * 13) * rock), lift = -14 * rock;
    const deep = mix(shade(look.water, -0.5), look.water, s.zoom), tint = mix(deep, look.water, 0.3), level = lerp(-R, GROUND + 26, s.air);
    if (s.zoom < 1) { shelf(g, look, { at: [0, 352], w: 6000, h: 60 }); g.rect(-3000, 412, 6000, 3000, { fill: shade(look.ground, -0.12) }); for (let i = -4; i < 5; i++) { const x = i * 700, face = shade(look.ground, -0.06); g.rect(x - 325, 452, 650, 300, { r: 6, fill: face, stroke: shade(look.ground, -0.5), width: 1.2 }).line([[x - 318, 745], [x - 318, 459], [x + 318, 459]], { stroke: shade(look.ground, 0.3), width: 1.4 }); g.circle([x + 9, 612], 27, { fill: look.edge, alpha: 0.22 }).circle([x, 600], 26, { fill: g.radial([x - 8, 591], 34, [[0, shade(look.brass, 0.6)], [0.45, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.3 }); } g.with({ clip: [[-3000, 352], [3000, 352], [3000, 412], [-3000, 412]] }, () => g.poly([[-250, 352], [282, 352], [400, 412], [-120, 412]], { fill: look.edge, alpha: 0.25 })); }
    cast(g, look, [range(60, (i) => polar(R + 4, (i / 60) * TAU)), [[-250, 190], [250, 190], [286, 330], [-286, 330]]], { by: [34, 22] });
    g.with({ at: [0, 340 + lift], rot }, () => g.with({ at: [0, -340] }, () => {
      const ball = range(90, (i) => polar(R, (i / 90) * TAU));
      g.with({ clip: ball }, () => {
        g.circle([0, 0], R, { fill: g.radial([-60, -90], R * 1.35, [[0, shade(look.ground, 0.34)], [1, shade(look.ground, 0.02)]]) });
        g.rect(-R, level, 2 * R, 2 * R, { fill: s.zoom >= 1 ? look.water : g.radial([-70, -110], R * 1.4, [[0, shade(deep, 0.2 * (1 - s.zoom))], [0.6, deep], [1, shade(deep, -0.28 * (1 - s.zoom))]]) });
        if (s.air > 0 && s.air < 1) g.line([[-R, level], [R, level]], { stroke: shade(look.water, 0.6), width: 2.4 });
        if (s.split > 0) g.rect(0, -R, R, 2 * R, { fill: g.linear([0, 0], [R, 0], [[0, alpha(look.brass, 0.26 * s.split)], [1, alpha(look.brass, 0.12 * s.split)]]) });
        // hills, trees and church stand on the snow
        const snow = mix(look.cream, tint, 0.1), hill = (pts, k) => g.poly(pts, { fill: mix(snow, mix(deep, shade(look.ground, 0.1), s.air), k), stroke: alpha(look.edge, 0.5), width: 0.9 });
        hill([[-R, 118], ...cubic([-R, 104], [-190, 74], [-90, 100], [0, 118], 14), ...cubic([0, 118], [110, 84], [210, 82], [R, 112], 14), [R, 260], [-R, 260]], 0.42);
        g.ellipse([0, GROUND + 10], 276, 40, { fill: snow, stroke: look.edge, width: 1 }).rect(-R, GROUND + 14, 2 * R, 160, { fill: snow });
        pine(g, look, -170, 148, 118, tint); pine(g, look, 176, 146, 102, tint); pine(g, look, 134, 142, 74, tint);
        const paintFlake = (f) => {
          const side = s.split > 0.5 ? (f.x < 0 ? "water" : "mix") : "mix", run = ((f.y0 - f.top) / (f.land - f.top) + (t * f.v.mix) / (f.land - f.top)) % 1, yl = lerp(f.top, f.land, run);
          let y, seenA = 1;
          if (going) { const T = pressed[1]; y = T < UP ? lerp(f.land, f.y0, easeOut(clamp(T / UP))) : f.y0 + fallen(f, pressed[0], T - UP); } else { y = lerp(f.y0 + fallen(f, side, s.T), yl, s.loop); seenA = lerp(1, Math.min(1, run * 14), s.loop); if (s.air > 0) { const q = beat < 0.5 ? lerp(f.land, f.y0, easeOut(beat / 0.5)) : f.y0 + fallen(f, "air", beat - 0.5); y = lerp(y, Math.min(q, f.land), s.air); } }
          const landed = y >= f.land; y = Math.min(y, f.land); const churn = rock * (landed ? 0 : 1), x = f.x + churn * 16 * Math.sin(t * 8 + f.i) + (landed ? 0 : 4 * Math.sin(t * 0.7 + f.i)), near = lerp(0.8, 1.25, (f.z + 262) / 524), sq = landed ? 0.42 : lerp(0.35, 0.95, 0.5 + 0.5 * Math.sin(t * 0.9 + f.i * 1.7));
          // flying in, the snow streams past on both sides, the near flakes fastest
          const fly = 1 + s.zoom ** 2 * (4 + 5 * near); g.ellipse([F[0] + (x - F[0]) * fly, F[1] + (y - F[1]) * fly], f.a * near, f.a * near * sq, { fill: mix(look.cream, tint, f.z < 0 ? 0.2 : 0), alpha: seenA * (1 - phase(s.zoom, 0.62, 0.98)) }, hash(f.i, 6) * 3 + (landed ? 0 : 0.5 * Math.sin(t * 0.8 + f.i)));
        };
        if (s.zoom < 1) for (const f of flakes) if (f.z < 20) paintFlake(f);
        church(g, look, tint);
        pine(g, look, -118, 176, 92, tint); pine(g, look, 214, 172, 80, tint);
        if (s.zoom < 1) for (const f of flakes) if (f.z >= 20) paintFlake(f);
        // the wall between the two halves slides in from above
        if (s.split > 0) { const y = lerp(-2 * R - 40, 0, s.split); g.rect(-4, y - R, 8, 2 * R, { fill: g.linear([-4, 0], [4, 0], [[0, look.cream], [0.4, shade(look.water, 0.3)], [1, shade(look.water, -0.35)]]), stroke: look.edge, width: 1.1 }); }
        if (s.zoom > 0) { // deep in the liquid: the church stands far off in the haze, light falls in from the upper left, and the far corner is dark
          const [x0, y0, x1, y1] = view, k = s.zoom ** 2, far = shade(look.water, -0.42); g.rect(-R, -R, 2 * R, 2 * R, { fill: look.water, alpha: 0.42 * k }).rect(-R, -R, 2 * R, 2 * R, { fill: g.linear([x0, y0], [x1, y1], [[0, alpha(shade(look.water, 0.35), 0.5)], [0.5, alpha(look.water, 0.1)], [1, alpha(far, 0.75)]]), alpha: k });
          const calm = tall ? 0 : k * s.weigh * (1 - s.flow) * (1 - s.trail), clear = shade(look.water, 0.18); if (calm > 0.01) g.rect(-R, -R, 2 * R, 2 * R, { fill: g.linear([x0, 0], [lerp(x0, x1, 0.44), 0], [[0, alpha(clear, 0.86)], [0.75, alpha(clear, 0.8)], [1, alpha(clear, 0)]]), alpha: calm }); // open water behind the words
          for (const [x, w, a] of [[-40, 26, 0.2], [6, 12, 0.14], [44, 34, 0.18], [104, 16, 0.14]]) { const q = 5 * Math.sin(t * 0.25 + x); g.poly([[x + q, -R], [x + w + q, -R], [x + w * 1.5 + 90 + q * 0.4, 120], [x + 90 + q * 0.4, 120]], { fill: g.linear([x, -R], [x + 90, 120], [[0, alpha(look.cream, a * 1.5)], [0.6, alpha(look.cream, a)], [1, alpha(look.cream, 0)]]), alpha: s.zoom }); } }
      });
      // ---- one flake, very close
      const fb = { x: F[0], v: { mix: vBlue, water: speed(0.0005, FLUIDS.water), air: speed(0.0005, FLUIDS.air) } }, landB = GROUND + 22;
      let yB = F[1] + 5 * Math.sin(t * 0.6) * (1 - s.zoom) + vBlue * s.T; if (going) { const T = pressed[1]; yB = T < UP ? lerp(landB, -200, easeOut(clamp(T / UP))) : -200 + fallen(fb, pressed[0], T - UP); } else if (s.air > 0) { const q = beat < 0.5 ? lerp(landB, -200, easeOut(beat / 0.5)) : -200 + fallen(fb, "air", beat - 0.5); yB = lerp(yB, Math.min(q, landB), s.air); }
      const B = [F[0], Math.min(yB, landB)], gap = vBlue * 0.5;
      // its neighbors sink alongside
      const far = phase(s.zoom, 0.35, 0.9); if (far > 0) for (const [dx, dy, a, r] of [[-24, -17, 0.62, 0.5], [31, -34, 0.5, -0.4], [-31, 16, 0.7, -0.3], [33, 9, 0.8, 0.35], [21, 27, 0.45, 0.7], [-19, 33, 0.4, -0.6], [-44, -40, 0.8, 0.4], [47, -58, 0.7, -0.5], [-34, -74, 0.6, 0.2], [30, -92, 0.75, 0.5], [-54, -31, 0.6, 0.6], [58, -20, 0.6, -0.2], [-38, -112, 0.7, -0.5]]) chip(g, look, [F[0] + dx * (1 + 0.9 * s.flow), F[1] + dy + Math.sin(t * 0.4 + dx) * 1.2], A * a, look.cream, { rot: r + 0.12 * Math.sin(t * 0.5 + dy), alpha: far * 0.85 });
      if (s.flow > 0.004) for (const line of FLOW) for (const m of [-1, 1]) { const pts = line.map(([r, z]) => [B[0] + m * r * A, B[1] + z * A * 1.05]); g.line(pts, { stroke: mix(look.water, look.blue, 0.42), thick: 0.34, alpha: 0.55 * s.flow, cap: "butt" }).line(pts, { stroke: look.cream, thick: 0.62, dash: [2.6, 6.4], dashAt: (t * 5) % 9, alpha: s.flow, cap: "butt" }); }
      if (s.trail > 0.002) for (let i = 6; i > 0; i--) { const y = B[1] - i * gap * s.trail; chip(g, look, [B[0], y], A, mix(look.blue, look.water, 0.35 + i * 0.06), { rot: 0.1 * Math.sin(i * 1.3) }); }
      if (s.weigh > 0.002) {
        const W = 21 * s.weigh, hold = W * HOLDS, drag = W * (1 - HOLDS) * Math.max(s.flow, s.trail), x = B[0], arrow = (X, a, b, color) => { const m = Math.sign(b - a), n = b - m * Math.min(4.4, Math.abs(b - a) * 0.5); g.poly([[X - 0.85, a], [X - 0.85, n], [X - 2.3, n], [X, b], [X + 2.3, n], [X + 0.85, n], [X + 0.85, a]], { fill: g.linear([X - 2.3, 0], [X + 2.3, 0], [[0, shade(color, 0.22)], [0.5, color], [1, shade(color, -0.16)]]), stroke: look.edge, width: 1.2 }); };
        const side = s.trail * 13; // beside the row of flakes, so the row stays clear
        arrow(x + side, B[1] + 2.6, B[1] + 2.6 + W, look.plum); arrow(x + side, B[1] - 2.2, B[1] - 2.2 - hold, look.cream);
        if (drag > 0.05) arrow(x + side, B[1] - 2.6 - hold, B[1] - 2.6 - hold - drag, look.hot);
        const a = phase(s.weigh, 0.6, 1); g.label("Weight", [x + side + 3, B[1] + 3 + W * 0.62 + (low ? 6 * g.px : 0)], { size: 15, anchor: "start", alpha: a, color: look.ink, halo: look.water }).label("Push of the liquid", [x + side + 3, B[1] - 2.2 - hold * 0.55], { size: 15, anchor: "start", alpha: a * (1 - s.flow), color: look.ink }).label("Drag", [x + side + 3, B[1] - 2.4 - hold - drag * 0.4 - (low ? 9 * g.px : 0)], { size: 15, anchor: "start", alpha: phase(Math.max(s.flow, s.trail), 0.6, 1), color: look.ink, halo: look.water });
      }
      if (s.trail > 0.5) g.label("Every half second", [B[0] - 11, B[1] - gap * 5.5 * s.trail], { size: 15, anchor: "end", alpha: phase(s.trail, 0.7, 1), color: look.ink });
      chip(g, look, B, A * lerp(1.15, 1, s.zoom), look.blue, { rot: 0.12 * Math.sin(t * 0.8) * (1 - s.zoom * 0.6) });
      // ---- the glass: seen by its edges, and by the window it reflects
      if (s.zoom < 0.96) g.with({ alpha: 1 - phase(s.zoom, 0.6, 0.95) }, () => {
        g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, alpha(look.cream, 0)], [0.86, alpha(look.cream, 0)], [0.95, alpha(look.cream, 0.14)], [1, alpha(look.cream, 0.42)]]) });
        const cres = (r0, r1, a0, a1, a) => g.poly([...range(24, (i) => polar(r0, lerp(a0, a1, i / 23))), ...range(24, (i) => { const k = i / 23; return polar(lerp(r0, r1, Math.sin(k * Math.PI)), lerp(a1, a0, k)); })], { fill: look.cream, alpha: a });
        cres(282, 252, rad(186), rad(252), 0.62); cres(284, 274, rad(12), rad(62), 0.4);
        const pane = (u0, u1, v0, v1) => g.poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap(([u, v], i, all) => range(6, (k) => { const n = all[(i + 1) % 4], a = lerp(u, n[0], k / 6), r = lerp(v, n[1], k / 6); return polar(r, rad(a)); })), { fill: look.cream, alpha: 0.5 });
        pane(210, 220, 196, 236); pane(222, 233, 196, 236); 
        g.circle([0, 0], R, { stroke: look.edge, width: 1.8 }).circle([0, 0], R - 5, { stroke: look.cream, width: 1.1, alpha: 0.6 });
        if (s.split > 0) for (const [txt, x] of [["Water", -96], [low ? "With\nglycerin" : "With glycerin", 96]]) g.label(txt, [x, -212], { size: 15, anchor: "middle", color: look.cream, alpha: phase(s.split, 0.7, 1) });
        // the base: turned wood with a brass band
        const curve = (y, rx, d, k = 1) => range(25, (i) => { const a = Math.PI - (i * Math.PI) / 24; return [rx * Math.cos(a) * k, y + d * Math.sin(a)]; });
        const ringOf = (y0, r0, y1, r1, d0, d1, c) => g.poly([...curve(y0, r0, d0), ...curve(y1, r1, d1).reverse()], { fill: g.linear([-r1, 0], [r1, 0], roundStops(c)), stroke: look.edge, width: 1.5 });
        ringOf(172, 246, 196, 252, 26, 27, look.brass); ringOf(196, 252, 300, 272, 27, 29, look.plum); ringOf(300, 280, 326, 286, 29, 30, shade(look.plum, 0.08));
        g.line([curve(302, 279, 29)], { stroke: shade(look.plum, 0.5), width: 1.4 }).line([curve(176, 244, 26)], { stroke: shade(look.brass, 0.6), width: 1.5 });
        for (let i = 0; i < 9; i++) g.line([curve(208 + i * 10 + 3 * hash(i, 7), 254 + i * 2, 27)], { stroke: shade(look.plum, i % 2 ? 0.16 : -0.3), width: 0.9, alpha: 0.55 });
        const plaque = [...range(13, (i) => { const x = -92 + (184 * i) / 12; return [x, 226 + 27 * Math.sqrt(1 - (x / 262) ** 2)]; }), ...range(13, (i) => { const x = 92 - (184 * i) / 12; return [x, 262 + 27 * Math.sqrt(1 - (x / 262) ** 2)]; })];
        g.poly(plaque, { fill: g.linear([-92, 230], [92, 290], [[0, shade(look.brass, 0.35)], [0.5, look.brass], [1, shade(look.brass, -0.25)]]), stroke: look.edge, width: 1.2 }); for (const x of [-82, 82]) g.circle([x, 269], 3.2, { fill: shade(look.brass, -0.45) });
        const done = going ? settle(pressed[0]) : 0, clock = going ? Math.min(Math.max(0, pressed[1] - UP), done) : 0;
        g.type(going ? `${clock.toFixed(1)} s` : "MARIAZELL", [0, going ? 275 : 273], going ? 32 : 21, { fill: look.edge, weight: 600, anchor: "middle", track: going ? 0 : 3 });
      });
    }));
  },
  notes: {
    answer: "The liquid holds the snow up. A plastic flake is only a little heavier than the water it pushes aside, so most of its weight is already carried. The small pull that is left has to drag the flake through thick liquid. Glycerin makes the water thicker still, so the flakes sink at a slow, steady speed.",
    meet: [["Vienna", "Erwin Perzy was trying to build a brighter lamp for surgeons around 1900 when his glass ball of water and white grit reminded him of snow. His first globe held a model of the church at Mariazell, like this one."], ["Honey", "A spoon sinks through honey in slow motion for the same reason."], ["Muddy rivers", "Fine mud takes days to settle in still water. The smaller the grain, the more the drag wins over its weight."], ["Winter mornings", "Real snowflakes fall at about 1 meter a second. A globe has its own snow, many times slower."]],
    number: ["3.7×", "How much thicker water gets when 40 percent of its weight is glycerin, at room temperature."],
    wrong: ["The snow falls slowly because it is so light.", "In air the same flakes drop at once. The liquid holds up most of their weight and drags on the rest."],
    about: { name: "Snow globe", wiki: "https://en.wikipedia.org/wiki/Snow_globe" }, see: ["motion/terminal-velocity", "water/buoyancy", "objects/smoke-alarm"],
  },
};
