import { TAU, clamp, hash, lerp, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { pose, push, round, sheet, skin, stream, wing } from "./parts.mjs";

// A turbofan, cut along its middle. x runs toward the tail, r is the distance from the axis. Every wall of the core comes from the same sum:
// the same mass of air passes each place every second, so the room it needs is MASS / (density x speed). Three times as much goes around the core.
const fine = (L, n) => L.flatMap((p, i) => (i === L.length - 1 ? [p] : range(n, (k) => { const u = k / n, a = L[Math.max(0, i - 1)], b = L[i + 1], c = L[Math.min(L.length - 1, i + 2)]; return p.map((v, j) => 0.5 * (2 * v + (b[j] - a[j]) * u + (2 * a[j] - 5 * v + 4 * b[j] - c[j]) * u * u + (3 * v - a[j] - 3 * b[j] + c[j]) * u ** 3)); }))); // a smooth curve through the points
const MASS = 1.62e6, AIR = 288, AROUND = 3;
// x, inner wall, temperature (kelvin), pressure (atmospheres), speed (m/s)
const CORE = [[-1000, 0, 288, 1, 55], [-300, 0, 274, 0.86, 170], [-238, 0, 270, 0.8, 188], [-185, 58, 268, 0.78, 204], [-135, 62, 337, 1.6, 130], [-105, 63, 337, 1.6, 135], [-80, 66, 337, 1.6, 145], [130, 92, 758, 22, 125], [165, 84, 758, 22, 38], [195, 84, 800, 21.8, 40], [255, 86, 1450, 21, 80], [285, 92, 1450, 20.5, 165], [394, 76, 910, 2.48, 230], [440, 60, 905, 2.4, 260], [500, 22, 735, 1, 620], [575, 0, 735, 1, 620], [1600, 0, 735, 1, 600]];
const COWL = [[-105, 112.6], [0, 130], [150, 135], [300, 135], [400, 126], [500, 88], [1600, 83]], DUCT = [[-105, 337, 1.6, 135], [-30, 337, 1.6, 150], [200, 337, 1.6, 165], [290, 295, 1, 290], [1600, 295, 1, 290]];
const look2 = (L, x) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] <= x) i++; const a = L[i], b = L[i + 1], u = smooth(clamp((x - a[0]) / (b[0] - a[0]))); return a.map((v, j) => lerp(v, b[j], u)); };
function core(x) { const [, ri, T, p, v] = look2(CORE, x), rho = (p * AIR) / T; return { ri, T, v, rho, ro: Math.sqrt(ri * ri + MASS / (rho * v)) }; }
const cowl = (x) => (x < -105 ? core(x).ro : look2(COWL, x)[1]);
function wall(x) { if (x < -105) { const c = core(x); return Math.sqrt(c.ri ** 2 + ((1 + AROUND) * MASS) / (c.rho * c.v)); } const [, T, p, v] = look2(DUCT, x); return Math.sqrt(cowl(x) ** 2 + (AROUND * MASS) / (((p * AIR) / T) * v)); }
const X0 = -1400, DX = 4, N = 1050, XS = range(N + 1, (i) => X0 + i * DX), WHEN = [0], GO = [0]; // when the air of the core, and the air around it, gets to each place
for (let i = 1; i <= N; i++) { const x = XS[i] - DX / 2; WHEN.push(WHEN[i - 1] + (DX * 200) / core(x).v); GO.push(GO[i - 1] + (DX * 200) / (x < -105 ? core(x).v : look2(DUCT, x)[3])); }
const when = (x) => { const k = clamp((x - X0) / DX, 0, N - 0.001), i = Math.floor(k); return lerp(WHEN[i], WHEN[i + 1], k - i); };
const where = (t) => { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; WHEN[m] <= t ? (a = m) : (b = m); } return XS[a] + DX * clamp((t - WHEN[a]) / (WHEN[b] - WHEN[a])); };
const ROW = (f, g2) => sheet(XS.map((x) => [x, -f(x)]), XS.map((x) => [x, -g2(x)]));
const HOTAIR = ROW((x) => core(x).ro, (x) => core(x).ri).map((q) => ({ ...q, T: WHEN })), COLDAIR = ROW(wall, cowl).map((q) => ({ ...q, T: GO })), warm = (T) => clamp((T - 300) / 1150);
const SHELL = fine([[-318, 214], [-313, 223], [-292, 232], [-230, 243], [-80, 250], [60, 246], [200, 222], [290, 190]], 5), LINER = [[-318, 214], [-314, 208], ...range(20, (i) => { const x = lerp(-300, 290, i / 19); return [x, wall(x)]; })], rowsC = range(9, (i) => -72 + i * 22.5), PUFF = 60, START = -250;
const puffAt = (s, env) => { const k = env.hands ? env.since.send ?? Infinity : Infinity; if (k < 1e6) return where(lerp(when(-420), when(640), clamp(k / 5))); return s.lap <= 0 || s.lap >= 1 ? s.p : s.lap < 0.4 ? lerp(900, 1500, s.lap / 0.4) : lerp(-1000, START, phase(s.lap, 0.4, 1)); }; // between the last two steps the puff leaves at the back and comes in again at the front

export default {
  ask: "How does a jet engine push an airplane?",
  live: true, still: 0.5,
  opening: { yaw: 0, pitch: 0, open: 1, p: -1300, lap: 0, tell: 0, thrust: 0 },
  frame: [-500, -262, 1180, 512], tall: [-330, -262, 640, 620],
  title: { set: { yaw: 57, pitch: -5, open: 0 }, frame: [-350, -226, 600, 440], tall: [-352, -268, 470, 540], at: "bl", room: [0.27, 0, 1.06, 0.97] },
  beats: [
    { say: "A fan about as tall as a person spins at the front of a jet engine and drags in air.", at: "r", room: [-0.13, 0, 0.55, 1], set: { yaw: 71, pitch: 4, open: 0 }, frame: [-250, -185, 470, 370], tall: [-200, -190, 290, 400] },
    { say: "Swing the cover open and look from the side. Most of the air goes around the middle and straight out the back. The rest goes into the core.", at: "bl", set: { p: -250 }, frame: [-500, -262, 1180, 512], tall: [-350, -270, 700, 640] },
    { say: "In the core, row after row of small spinning blades push the air into less and less room. It ends up packed eight times as tightly, and the squeezing alone makes it hotter than a kitchen oven.", at: "bl", flood: "steel", set: { p: 122, tell: 1 }, frame: [-116, -176, 268, 128], tall: [-14, -200, 172, 150] },
    { say: "Fuel sprays in and burns. The air gets about 700 °C hotter and swells to almost twice its size. More squeezed air keeps coming from the front, so the only way out is the back.", at: "bl", flood: "steel", set: { p: 263, tell: 1 }, frame: [152, -146, 146, 78], tall: [172, -154, 114, 100] },
    { say: "On its way out, the hot air spins another set of blades, the turbine. A shaft down the middle carries that spin all the way to the front.", at: "bl", flood: "steel", set: { p: 432, tell: 1 }, frame: [246, -186, 254, 214], tall: [296, -186, 164, 200] },
    { say: "The fire at the back turns the fan at the front.", size: "l", at: "bl", set: { yaw: 33, pitch: 15, p: 470 }, frame: [-420, -300, 900, 600], tall: [-330, -330, 660, 660] },
    { say: "The hot air still has plenty of push left. It shoots out three times as fast as it went in.", at: "tr", set: { p: 640, tell: 1 }, frame: [330, -225, 520, 300], tall: [380, -215, 330, 330] },
    { say: "The engine throws all this air backward, and the air pushes the engine forward. The air from the fan leaves more slowly, but there is so much of it that it does more than half of the pushing.", at: "bl", set: { p: 900, thrust: 1 }, frame: [-620, -262, 1310, 512], tall: [-400, -400, 1040, 700] },
  ],
  play: { say: "Drag the puff of air through the engine. Find where it is hottest, and where its 60 dots are packed the tightest.", at: "bl", set: { p: START, lap: 1, tell: 2, thrust: 0 }, frame: [-440, -262, 1120, 512], tall: [-318, -300, 840, 1000], low: { at: "br" } },
  handles: [{ key: "p", min: -280, max: 490, label: "Where the puff of air is, from front to back", value: (s, env) => { const x = puffAt(s, env), c = core(x); return `${x < -185 ? "In front of the fan" : x < 130 ? "Among the small blades that squeeze it" : x < 290 ? "In the fire" : x < 394 ? "In the turbine" : "On its way out"}: ${Math.round((c.T - 273) / 5) * 5} degrees Celsius, ${c.rho.toFixed(1)} times as dense as the air outside`; }, from: 9, at: (s, env) => { const x = puffAt(s, env), c = core(x); return [x, -(c.ri + c.ro) / 2]; }, drag: (p) => p[0] }],
  buttons: [{ name: "send", label: "Send it through", from: 9, lasts: 5, says: "The puff is squeezed tight, then burned, and rushes out at the back" }],
  draw(g, s, env) {
    const { look, t } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), Q = pose(w), P = ([x, y]) => w.p([x, 0, y]), see = env.view, spin = t * 70, fast = t * 95;
    const dark = shade(look.steel, -0.42), pale = shade(look.steel, 0.42), far = range(29, (i) => -0.25 + i / 56), front = far.map((v) => v + 0.5), xs = (a, b, n = 40) => range(n + 1, (i) => lerp(a, b, i / n));
    const both = (f) => { f(1); f(-1); }, area = (a, b, f0, f1, k, n) => { const L = xs(a, b, n); return [...L.map((x) => P([x, k * f0(x)])), ...L.reverse().map((x) => P([x, k * f1(x)]))]; };
    const metal = (r, c) => g.linear(P([0, r]), P([0, -r]), [[0, shade(c, -0.05)], [0.28, shade(c, 0.3)], [0.6, c], [1, shade(c, -0.42)]]);
    // the pylon that hangs the engine under the wing, and the far half of the cover
    skin(g, look, Q, wing(look, { up: true, root: 330, tip: 520, span: 1300, x: -70, z: 236, sweep: 60, thick: 0.75, color: shade(look.cream, -0.05), round: 0.01 }));
    skin(g, look, Q, { ...round(SHELL, look.cream), vs: far, both: true });
    skin(g, look, Q, { ...round(LINER, (u) => (u < 0.1 ? pale : shade(look.cream, -0.1))), vs: far, both: true });
    const inside = (f) => g.poly(area(-105, 500, f, (x) => -f(x), 1), { fill: g.linear(P([395, 0]), P([500, 0]), [[0, dark], [1, shade(look.steel, 0.02)]]) });
    if (s.open <= 0) { air(g, look, P, COLDAIR, t, 200, 2700, see, null); air(g, look, P, HOTAIR, t, 460, 2700, see, 1); inside(cowl); } else {
      air(g, look, P, COLDAIR, t, -184, 2700, see, null);
      inside(cowl);
      // hot parts: the wheels and shafts first, then the air, the blades and the walls
      const shaft = (a, b, r, c, a0) => { g.poly([P([a, r]), P([b, r]), P([b, -r]), P([a, -r])], { fill: metal(r, c), stroke: look.edge, width: 1.1 }); for (let i = 0; i < 6; i++) { const q = rad(a0) + (i / 6) * TAU; if (Math.sin(q) > 0) g.line([P([a, r * Math.cos(q)]), P([b, r * Math.cos(q)])], { stroke: shade(c, -0.4), width: 1, alpha: 0.8 * Math.sin(q) }); } };
      const copper = mix(look.wood, look.dope, 0.22); shaft(-150, 410, 10, copper, spin);
      both((k) => {
        g.poly([[128, 82], [140, 26], [272, 26], [276, 84], [283, 84], [283, 17], [120, 17], [120, 82]].map(([x, y]) => P([x, k * y])), { fill: pale, stroke: look.edge, width: 1.1 }); // the outer shaft
        g.poly([[318, 78], [396, 62], [404, 10], [412, 10], [404, 74], [396, 77], [318, 90]].map(([x, y]) => P([x, k * y])), { fill: copper, stroke: look.edge, width: 1.1 });
        g.poly([[-150, 10], [-140, 55], [-134, 55], [-134, 10]].map(([x, y]) => P([x, k * y])), { fill: copper, stroke: look.edge, width: 1.1 });
        for (const x of rowsC) g.poly([[x - 3.5, core(x).ri - 8], [x - 1.6, core(x).ri - 22], [x - 4, core(x).ri - 30], [x + 4, core(x).ri - 30], [x + 1.6, core(x).ri - 22], [x + 3.5, core(x).ri - 8]].map(([a, y]) => P([a, k * y])), { fill: pale, stroke: look.edge, width: 1 });
        g.poly(area(-84, 128, (x) => core(x).ri, (x) => core(x).ri - 9, k), { fill: pale, stroke: look.edge, width: 1.1 }).poly(area(276, 312, (x) => core(x).ri, (x) => core(x).ri - 9, k), { fill: pale, stroke: look.edge, width: 1.1 });
        g.poly(area(132, 274, (x) => core(x).ri, (x) => core(x).ri - 4, k), { fill: shade(look.steel, 0.1), stroke: look.edge, width: 1.1 });
      });
      air(g, look, P, HOTAIR, t, -184, 2700, see, 1);
      flames(g, look, P, t);
      // rows of blades: every other row spins, the rows between stand still and are fixed to the wall
      const rows = (x, wide, n, a0, c) => { if (P([x, 0])[0] < see[0] - 60 || P([x, 0])[0] > see[2] + 60) return; const { ri, ro } = core(x), d = (0.42 * wide) / ri; for (let i = 0; i < n; i++) { const q = rad(a0) + (i / n) * TAU, z = Math.cos(q); if (Math.sin(q) < 0 || Math.abs(z) * ro < ri) continue; const k = Math.sign(z), lo = (r, e) => k * Math.max(ri, r * Math.abs(Math.cos(q + e))); g.poly([P([x - wide / 2, lo(ri, -d)]), P([x - wide / 2, lo(ro - 0.6, -d)]), P([x + wide / 2, lo(ro - 0.6, d)]), P([x + wide / 2, lo(ri, d)])], { fill: shade(c, 0.24 * z * k - 0.08), stroke: look.edge, width: 0.8 }); } };
      rowsC.forEach((x, i) => rows(x, 9 - i * 0.35, 34, fast + i * 7, pale)); rows(300, 13, 30, fast, pale); [330, 356, 382].forEach((x, i) => rows(x, 12, 30, spin + i * 5, copper));
      both((k) => {
        const still = (x, wide, c) => { const { ri, ro } = core(x); g.poly([[x - wide / 2, ro + 2], [x - wide * 0.4, ri + 0.5], [x + wide * 0.3, ri + 0.5], [x + wide / 2, ro + 2]].map(([a, y]) => P([a, k * y])), { fill: c, stroke: look.edge, width: 0.9 }); };
        rowsC.forEach((x, i) => still(x + 11.2, 7 - i * 0.3, look.cream)); [280, 315, 343, 369].forEach((x) => still(x, 9, look.cream));
        // walls of the core, cut
        g.poly(area(-104, 498, cowl, (x) => core(x).ro, k, 90), { fill: shade(look.steel, -0.2) });
        for (const x of [-40, 40, 92, 300, 352, 410]) g.poly([P([x - 1.6, k * core(x).ro]), P([x - 1.6, k * cowl(x)]), P([x + 1.6, k * cowl(x)]), P([x + 1.6, k * core(x).ro])], { fill: pale, stroke: look.edge, width: 0.9 });
        g.poly(area(-104, 498, (x) => core(x).ro + 5, (x) => core(x).ro, k, 90), { fill: pale, stroke: look.edge, width: 1.1 }).poly(area(-104, 499, cowl, (x) => Math.max(core(x).ro, cowl(x) - 4), k, 90), { fill: look.cream, stroke: look.edge, width: 1.2 });
        g.poly([[170, 131], [170, 106], [173, 98], [180, 96], [180, 101], [176, 106], [176, 131]].map(([x, y]) => P([x, k * y])), { fill: look.dope, stroke: look.edge, width: 1.1 }); // the pipe that brings the fuel
        // vanes behind the fan, and the wall of the cover, cut
        g.poly([[-66, 118], [-58, 197], [-30, 197], [-38, 124]].map(([x, y]) => P([x, k * Math.min(y + (y > 150 ? wall(x) - 197 : cowl(x) - y), 999)])), { fill: shade(look.cream, k > 0 ? 0 : -0.14), stroke: look.edge, width: 1.1 });
        if (s.open > 0.01) { const L = [...LINER, ...[...SHELL].reverse()].map(([x, y]) => P([x, k * y])); g.poly(L, { fill: look.cream }).hatch(L, { stroke: shade(look.cream, -0.4), gap: 9, width: 0.8, alpha: 0.7 }).poly(L, { stroke: look.edge, width: 1.5 }); }
        g.poly(area(394, 574, (x) => core(x).ri, () => 0, k), { fill: metal(76, shade(look.steel, 0.12)) }).line(xs(394, 574).map((x) => P([x, k * core(x).ri])), { stroke: look.edge, width: 1.3 });
      });
    }
    const door = (rings, color, k, o) => { if (k >= 1) return; const h = Math.max(...rings.map((r) => r[1])), up = (env.tall ? 1500 : 800) * phase(k, 0.4, 1) ** 1.4; skin(g, look, pose(w, { at: [0, 0, h + up], roll: 105 * phase(k, 0, 0.8) }), { ...round(rings, color, { z: -h, ...o }), vs: front, both: true, width: 1.5 }); };
    door(range(24, (i) => { const x = lerp(-105, 500, i / 23); return [x, cowl(x)]; }), shade(look.steel, 0.2), clamp((s.open - 0.3) / 0.7));
    fan(g, look, w, Q, spin);
    air(g, look, P, COLDAIR, t, -1400, -184, see, null); air(g, look, P, HOTAIR, t, -1400, -184, see, 1);
    puff(g, look, P, s, env, t);
    // the near halves of both covers hinge at the top, as they do on a parked airplane
    door(SHELL, (u) => (u < 0.29 ? pale : look.cream), clamp(s.open / 0.9), { marks: [0.29, 0.62].map((u) => ({ uv: range(41, (i) => [u, 0.25 + i / 80]), width: 1, alpha: 0.6 })) });
    if (s.lap > 0.45) loupe(g, look, s, env, t);
    if (s.thrust > 0) {
      // each arrow is mass of air x speed gained. The big one is their sum
      const k = s.thrust, a = (MASS * (620 - 60)) / 1.9e9 * 250 * k, b = (AROUND * MASS * (290 - 60)) / 1.9e9 * 250 * k, red = shade(look.stream, -0.22);
      push(g, look, P([516, -52]), [a, 0], { color: red, thick: 26 }); push(g, look, P([330, -160]), [b, 0], { color: red, thick: 26 }); push(g, look, P(env.tall ? [165, 330] : [-330, -150]), [-(a + b), 0], { thick: 34 }); // on a phone it stands on the strut, where the push goes into the wing
    }
  },
  notes: {
    answer: "It throws air backward, and the air pushes it forward. A spinning fan drags air in. Part of that air is squeezed, heated by burning fuel, and let out at the back, much faster than it came in. On the way it spins a turbine, which keeps the fan turning. In a turbofan like this one, the fan alone throws back most of the air.",
    meet: [["At the airport window", "Look for a white curl painted on the cone in the middle of the fan. It shows the ground crew at a glance that the engine is turning."], ["Inside the fire", "The gas that hits the first turbine blades is hotter than the melting point of their metal. Cooler air blown out through tiny holes in each blade keeps it solid."], ["The first jet flight", "Hans von Ohain in Germany and Frank Whittle in England each worked out a jet engine on his own. The Heinkel He 178 flew first, in August 1939."]],
    number: ["3.4 m", "The width of the fan on the GE9X, the engine of the Boeing 777X. In engines like it, about ten times as much air goes around the core as through it."],
    wrong: ["The jet pushes against the air behind the airplane.", "The engine pushes on the air passing through it, and that same air pushes back on the engine. A rocket throws its own gas in the same way, so it works where there is no air at all."],
    about: { name: "Jet engine", wiki: "https://en.wikipedia.org/wiki/Jet_engine" }, see: ["flight/propeller", "motion/action-and-reaction", "spaceflight/rocket-thrust"],
  },
};
/** Air drawn in short lengths, so its color can follow its temperature. hot: 1 for the core, null for the air around it. */
function air(g, look, P, piece, t, a, b, see, hot) {
  const n = hot ? 4 : g.px < 0.35 ? 3 : 12, i0 = Math.round((a - X0) / DX), i1 = Math.round((b - X0) / DX); if (P([a, 0])[0] > see[2] || P([Math.min(b, 2700), 0])[0] < see[0]) return;
  for (let i = i0; i < i1; i += n) {
    const j = Math.min(i1, i + n), x = XS[i], h = piece[0].a[i][1] - piece[5].b[i][1]; if (P([XS[j], 0])[0] < see[0] - 4 || P([x, 0])[0] > see[2] + 4) continue;
    stream(g, look, piece.map((q) => { const f = (L) => L.slice(i, j + 1).map(([m, y]) => P([m, -y])); return { a: f(q.a), b: f(q.b), c: f(q.c), T: q.T.slice(i, j + 1) }; }), { t, hot: hot ? 2 : -1, heat: hot ? warm(core(x + 8).T) : 0, tint: look.dope, speed: 150, gap: hot ? 62 : 90, long: hot ? 22 : 34, weight: clamp(-h / 62, 0.22, 1.25) });
  }
}
/** Burning fuel: long tongues that start at the pipe and lean back. */
function flames(g, look, P, t) {
  for (const k of [1, -1]) for (const [c, r, len, a] of [[look.stream, 11, 78, 0.95], [look.dope, 7.6, 60, 1], [look.cream, 4, 36, 1]]) for (const [y, q] of [[98.5, 0]]) {
    const up = range(17, (i) => { const u = i / 16, sway = Math.sin(t * 11 - u * 7 + q + k) * 1.5 * u + Math.sin(t * 17 - u * 12) * 0.7 * u, L = len * (1 + 0.05 * Math.sin(t * 9 + r)); return [181 + u * L, y + sway, r * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08) ** 0.62)]; });
    g.poly([...up.map(([x, m, h]) => P([x, k * (m + h)])), ...[...up].reverse().map(([x, m, h]) => P([x, k * (m - h)]))], { fill: c, alpha: a, ...(c === look.stream ? { stroke: shade(look.stream, -0.4), width: 0.9 } : {}) });
  }
}
/** The fan, and the cone in the middle of it with its painted curl. */
function fan(g, look, w, Q, spin) {
  const n = 22, rs = range(8, (i) => lerp(58, 199, i / 7)), list = range(n, (i) => {
    const a0 = rad(spin) + (i / n) * TAU, at = (r, e) => { const u = (r - 58) / 141, st = lerp(0.42, 1.08, u), c = 35 * (0.92 + 0.12 * Math.sin(u * 3)), q = a0 + (e * c * Math.sin(st)) / r + 0.16 * Math.sin(u * 2.6); return [-160 + e * c * Math.cos(st), r * Math.sin(q), r * Math.cos(q)]; };
    const m = at(130, 0); return { z: w.depth(m), at };
  }), lit = shade(look.steel, 0.16), ring = w.eye[0] < -0.62; if (ring) list.push({ ...list[0], half: true }); else list.sort((a, b) => b.z - a.z);
  for (const { at, half } of list) {
    for (let i = 1; i < rs.length; i++) for (const [e0, e1] of half ? [[-1, -0.1]] : [[-1, -0.1], [-0.1, 1]]) { const a = at(rs[i - 1], e0), b = at(rs[i], e0), c = at(rs[i], e1), d = at(rs[i - 1], e1), u = c.map((v, k) => v - a[k]), v = d.map((x, k) => x - b[k]); let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...N) || 1, f = N[0] * w.eye[0] + N[1] * w.eye[1] + N[2] * w.eye[2] < 0 ? -1 : 1, k = w.tone(N.map((x) => (x * f) / l), shade(lit, e0 < -0.5 ? 0.12 : -0.06), 0.35); g.poly([a, b, c, d].map(w.p), { fill: k, stroke: k, width: 0.8 }); }
    const le = rs.map((r) => w.p(at(r, -1))), te = rs.map((r) => w.p(at(r, 1))); (half ? g.line(le, { stroke: look.edge, width: 1.2 }) : g.poly([...le, ...te.reverse()], { stroke: look.edge, width: 1.2 })).line(rs.map((r) => w.p(at(r, -0.93))), { stroke: shade(look.steel, 0.75), width: 2 });
  }
  const cone = [[-240, 0.1], [-238, 8], [-230, 20], [-216, 35], [-200, 48], [-185, 57], [-166, 61], [-140, 62]], S = round(cone, look.steel); skin(g, look, Q, { ...S, vs: 44, gloss: 0.5 });
  for (let i = 0; i < 40; i++) { const f = (q) => 0.05 + 0.5 * q, a = (q) => spin / 360 + 0.95 * q, wide = (q) => 0.07 * Math.sin(Math.PI * clamp(q * 0.93 + 0.07)) ** 0.7, q0 = i / 40, q1 = (i + 1) / 40, pts = [S.S(f(q0), a(q0) - wide(q0)), S.S(f(q1), a(q1) - wide(q1)), S.S(f(q1), a(q1) + wide(q1)), S.S(f(q0), a(q0) + wide(q0))], m = S.S(f(q0), a(q0)), r = Math.hypot(m[1], m[2]) || 1, N = [-0.72, (0.69 * m[1]) / r, (0.69 * m[2]) / r]; if (N[0] * w.eye[0] + N[1] * w.eye[1] + N[2] * w.eye[2] < 0.02) continue; g.poly(pts.map(w.p), { fill: look.cream, stroke: look.cream, width: 0.8 }); }
}
/** One puff of air: the same dots all the way, spread through the room that much air takes up at this place. */
function puff(g, look, P, s, env, t, zoom = 1) {
  const p = puffAt(s, env); if (p < -900) return; const mid = when(p), D = 62, X = (q) => where(mid + (q - 0.5) * D), px = g.px, c = core(p), L = range(15, (i) => X(i / 14));
  const box = [...L.map((x) => P([x, core(x).ro - 0.4])), ...[...L].reverse().map((x) => P([x, core(x).ri + 0.4]))], hot = warm(c.T), ink = mix(look.steel, look.stream, smooth(clamp(hot * 1.5)));
  g.poly(box, { fill: mix(look.cream, look.dope, 0.45 * hot), alpha: 0.93, stroke: look.edge, width: 2 });
  g.with({ clip: box }, () => { for (let i = 0; i < PUFF; i++) { const u = ((i % 10) + 0.5 + 0.7 * (hash(i, 3) - 0.5)) / 10, v = (Math.floor(i / 10) + 0.5 + 0.7 * (hash(i, 7) - 0.5)) / 6, x = X(u), q = core(x), h = q.ro - q.ri, j = (0.012 + 0.03 * hot) * Math.sin(t * (9 + 16 * hash(i, 9)) + i), y = lerp(q.ri, q.ro, clamp(v + j, 0.03, 0.97)); g.circle(P([x, y]), Math.min(zoom > 1 ? 1.35 : Math.max(1.35, 1.7 * px), h * 0.066) * zoom, { fill: ink }); } });
  if (s.tell > 0) {
    // the temperature sits in the hollow wall above the puff when there is room, and over the wall when there is not
    const hollow = cowl(p) - 4 - (c.ro + 5), room = smooth(clamp((hollow / px - 30) / 14)), y = lerp(Math.max(cowl(p - 28 * px), cowl(p), c.ro) + 12 * px, c.ro + 5 + hollow / 2 - 6 * px, room), C = `${Math.round((c.T - 273) / 5) * 5} °C`.replace("-", "−");
    const big = clamp(s.tell - 1), tx = Math.min(env.view[2] - 24 * px, 690), y2 = -188 - 8 * px; // on the last screen it stands large: in the sky, or beside the glass on a phone
    const dense = `${c.rho >= 1 ? c.rho.toFixed(1) : c.rho.toFixed(2)} × as dense`;
    if (big > 0) { if (env.tall) g.label(C, [118, 474], { size: 32, serif: true, anchor: "start", alpha: big }).label(`${dense}\nas the air outside`, [118, 474 + 34 * px], { size: 14, anchor: "start", alpha: big }); else if (env.low) { const at = [env.view[2] - 0.36 * (env.view[2] - env.view[0]) - (env.low + 16) * px, env.view[1] + 78 * px]; g.label(C, at, { size: 28, serif: true, anchor: "start", alpha: big, halo: true }).label(`${dense} as the air outside`, [at[0], at[1] + 19 * px], { size: 13, anchor: "start", alpha: big, halo: true }); } else g.label(C, [tx, y2 - 38 * px], { size: 46, serif: true, anchor: "end", alpha: big }).label(`${dense} as the air outside`, [tx, y2], { size: 16, anchor: "end", alpha: big }); }
    if (big < 1) g.label(C, P([p, y]), { size: 20, serif: true, color: mix(look.ink, look.cream, room), halo: mix(look.cream, shade(look.steel, -0.42), room), alpha: clamp(s.tell) * (1 - big) });
  }
}
/** A magnifying glass over the puff. Its strength never changes, so the dots in it really do crowd together and spread out. */
function loupe(g, look, s, env, t) {
  const p = puffAt(s, env), c = core(p), Z = env.tall ? 5 : 3.2, R = env.tall ? 186 : 108, O = [(env.tall ? -112 : env.low ? 530 : 574) + (env.tall ? 1050 : 760) * (1 - phase(s.lap, 0.45, 1)), env.tall ? 490 : 201], mid = (c.ri + c.ro) / 2, P = ([x, y]) => [O[0] + (x - p) * Z, O[1] - (y - mid) * Z];
  const rim = range(80, (i) => [O[0] + R * Math.cos((i / 80) * TAU), O[1] + R * Math.sin((i / 80) * TAU)]), L = range(41, (i) => p + (R / Z) * (i / 20 - 1) * 1.04), pale = shade(look.steel, 0.42), copper = mix(look.wood, look.dope, 0.22);
  const strip = (f, h) => g.poly([...L.map((x) => P([x, f(x)])), ...[...L].reverse().map((x) => P([x, f(x) + h]))], { fill: pale, stroke: look.edge, width: 1.1, alpha: phase(p, -235, -175) }), row = (x, wide, color, lean) => { if (Math.abs(x - p) > R / Z + wide) return; const { ri, ro } = core(x); g.poly([P([x - wide / 2, ro]), P([x - wide * (0.5 - lean), ri]), P([x + wide * (0.5 - lean), ri]), P([x + wide / 2, ro])], { fill: color, stroke: look.edge, width: 1 }); };
  g.poly(rim.map(([x, y]) => [x + R * 0.05, y + R * 0.07]), { fill: look.shadow, alpha: 0.25 });
  g.with({ clip: rim }, () => {
    g.poly(rim, { fill: shade(look.steel, -0.3) });
    air(g, look, P, HOTAIR, t, -1400, 2700, [O[0] - R, 0, O[0] + R, 0], 1);
    if (p > -235) { strip((x) => core(x).ro, 5); strip((x) => core(x).ri - 7, 7); }
    flames(g, look, P, t);
    rowsC.forEach((x, i) => { row(x, 9 - i * 0.35, pale, 0); row(x + 11.2, 7 - i * 0.3, look.cream, 0.15); }); row(300, 13, pale, 0); [330, 356, 382].forEach((x) => row(x, 12, copper, 0)); [280, 315, 343, 369].forEach((x) => row(x, 9, look.cream, 0.15));
    puff(g, look, P, { ...s, tell: 0 }, env, t, Z);
  });
  g.poly(rim, { stroke: look.edge, thick: R * 0.085 }).poly(rim, { stroke: look.dope, thick: R * 0.058 }).line(rim.slice(42, 66), { stroke: shade(look.dope, 0.6), thick: R * 0.014 });
}
