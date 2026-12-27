import { add, clamp, cubic, hash, lerp, mod, phase, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { atom, ball, cone, electron, flame, glass, places, sign } from "./parts.mjs";
import { cup, seatAngle } from "./_electron-shell.mjs";

// One long zoom around one spot. Sodium sits at 0,0 and chlorine at d,0. 0.658 units are one picometer.
// Pulling the electron off sodium costs 5.14 eV and chlorine gives back 3.61. The pull between two charges d apart is worth 14.4 eV per 0.1 nm,
// so the trade pays as soon as d is under 14.4 / (5.14 - 3.61) = 9.4, or 0.94 nanometers. That is 619 units here.
const JUMP = 619, TOUCH = 186, OUTER = { R: 149, m: 137, hole: 125 }, NADIRS = [0, 90, 180, 270], CLDIRS = [180, 270, 0, 90];
const part = (t, a, b) => clamp((t - a) / (b - a));
/** The line from sodium to chlorine: level on a wide page, climbing to the upper right on a phone (tip), so that the two fill the page. */
const slope = (s, tall) => { const a = rad(tall ? 58 * s.tip : s.rise); return [Math.cos(a), -Math.sin(a)]; };
/** The story of the pair as one number: 0 to 1 the electron crosses, 1 to 2 the empty cup drops, 2 to 3 the lids close. */
const stage = (s) => (s.auto > 0 ? part(s.d, JUMP, 588) + part(s.d, 588, 470) + part(s.d, 440, 300) : s.q);
/** On the way to the last screen the crystal comes apart first, and only then do the two atoms separate. */
const calm = (s) => { const a = s.auto; if (a <= 0 || a >= 1) return s; return { ...s, heap: 1 - phase(a, 0.02, 0.75), grow: Math.max(0, 1 - a / 0.76), d: lerp(TOUCH, TOUCH + (s.d - TOUCH) / a, phase(a, 0.77, 1)), tip: phase(a, 0.77, 1) }; };
const chlorine = (e) => ({ c: "chlorine", r: lerp(115, 119, e), rings: [lerp(34, 35, e), lerp(68, 71, e), lerp(103, 107, e)], e: [2, 8, 7], mass: 35, z: 17, charge: -1 });
const spot = (R, a, pitch) => [R * Math.cos(rad(a)), R * Math.sin(rad(a)) * Math.sin(rad(pitch)) - 4 * Math.cos(rad(pitch))];

function pair(g, look, s, env) {
  const { d, pitch } = s, q = stage(s), e = phase(q, 0, 1), drop = 2300 * clamp(q - 1) ** 2, open = 1 - clamp((q - 2) / 0.62), painted = part(q, 2.6, 3), u = slope(s, env.tall), cp = Math.cos(rad(pitch)), sp = Math.sin(rad(pitch)), Cl = chlorine(e), C = [d * u[0], d * u[1]];
  const seats = range(8, (i) => ({ a: seatAngle(2, i, OUTER.m, NADIRS), on: i === 0 && q <= 0 })), core = [0, 15 * cp * (1 - phase(q, 1, 1.6))];
  const mark = (at, r, n) => { // once the lid is shut its sign is painted on: a stroke down, then one across
    if (painted <= 0) return; const R = r * 0.42, T = R * 0.25 + 3 * g.px, L = R + T, V = n > 0, box = (x, y, w, h) => [[at[0] + x, at[1] + y], [at[0] + x + w, at[1] + y], [at[0] + x + w, at[1] + y + h], [at[0] + x, at[1] + y + h]], down = V ? phase(painted, 0, 0.55) : 0, over = phase(painted, V ? 0.45 : 0, 1);
    if (painted >= 1) sign(g, look, at, R, n); else g.with({ clip: [...(over > 0 ? [box(-L, -T, 2 * L * over, 2 * T)] : []), ...(down > 0 ? [box(-T, -L, 2 * T, 2 * L * down)] : [])] }, () => sign(g, look, at, R, n));
  };
  // shadows first, then sodium: the outer cup with the rest of the atom sitting in it
  const under = lerp(149, 67, phase(q, 1, 1.32)); g.shadow([under * 0.16, 20 + under * 0.7 * cp], under * 1.3, under * lerp(0.42, 1.25, sp), 0.4);
  if (drop < 2290) cup(g, look, { C: look.sodium, cup: OUTER, at: [-0.1 * drop, drop], pitch, seats, base: 67 }, () => atom(g, look, "Na+", { at: [0.1 * drop + core[0], core[1] - drop], pitch, open })); else atom(g, look, "Na+", { at: core, pitch, open });
  mark(core, 67, 1);
  const P = places("Cl", { dirs: CLDIRS }); P[1].on = q >= 1 ? 1 : 0;
  atom(g, look, Cl, { at: C, pitch, open, places: P, shadow: 1 }); mark(C, Cl.r, -1);
  if (q > 0 && q < 1) { // the leap, with the way it came
    const a = spot(OUTER.m, seats[0].a, pitch), b = add(C, spot(Cl.rings[2], P[1].a, pitch)), k = env.tall ? s.tip : 0, way = cubic(a, add(a, [d * lerp(0.16, 0.08, k), -d * lerp(0.3, 0.36, k)]), add(b, [-d * lerp(0.2, 0.34, k), d * lerp(-0.36, 0.12, k)]), b, 60), at = e * 60, i = Math.min(59, Math.floor(at)), p = [lerp(way[i][0], way[i + 1][0], at - i), lerp(way[i][1], way[i + 1][1], at - i)];
    for (let j = 3; j < i - 2; j += 3) g.circle(way[j], 2.1, { fill: look.edge, alpha: 0.65 });
    electron(g, look, p);
  }
  pulls(g, look, s, q, u);
}
/** The pull between them falls with the square of the distance. Both feel the same. */
function pulls(g, look, s, q, u = [1, 0]) {
  const { d } = s;
  const F = 150 * (TOUCH / d) ** 2 * s.arrows * phase(q, 1, 1.25) * (1 - phase(s.grow, 0, 0.2));
  if (F > 1) for (const [x, up, n] of [[0, 67 + 34, 1], [d, 119 + 34, -1]]) { const c = [x * u[0] + up * u[1], x * u[1] - up * u[0]]; g.arrow(add(c, u, (-n * F) / 2), add(c, u, (n * F) / 2), { stroke: look.ink, width: 4 * Math.min(1, F / 20), head: Math.min(16, F * 0.27) }); }
}

// ---- wide: a flask of chlorine with sodium burning in it. The two atoms float in its gas, right of the flame.
const V = cone({ at: [-2600, 6200], w: 6500, h: 15500, neck: 1500, thick: 300 }), AX = -2600;
function blaze(g, look, s, env, wide) {
  const [x0, , x1, y1] = env.view, t = env.t ?? 0, wood = mix(look.wood, look.night, 0.45 * s.night);
  g.with({ at: [(env.tall ? 1100 : 850) - 90000 * (1 - s.lab), 1000] }, () => { // set so that the two atoms stay near the middle of the page while the camera pulls out
    g.rect(x0 - 1000, 5300, x1 - x0 + 91000, Math.max(1, y1 - 5290), { fill: wood }).rect(x0 - 1000, 7100, x1 - x0 + 91000, Math.max(1, y1 - 7090), { fill: shade(wood, -0.22) }).line([[x0 - 1000, 5300], [x1 + 90000, 5300]], { stroke: look.edge, width: 1.2 }).line([[x0 - 1000, 7100], [x1 + 90000, 7100]], { stroke: shade(wood, 0.3), width: 1 });
    g.ellipse([AX, 6300], 7400, 620, { fill: look.edge, alpha: 0.4 }).ellipse([AX, 6300], 5200, 420, { fill: look.flame, alpha: 0.35 });
    glass(g, look, V, { part: "back", fill: 0.16 }); g.poly(V.wall, { fill: alpha(look.chlorine, 0.42) });
    g.with({ clip: V.wall }, () => {
      g.glow([AX, 300], 6800, look.flame, 0.95).glow([AX, 300], 3000, look.cream, 0.7);
      for (let i = 0; i < 34; i++) { // white smoke climbs from the flame, turns over under the neck and sinks along the glass
        const u = mod(hash(i, 21) + t * 0.045, 1), side = i % 2 ? 1 : -1, y = u < 0.42 ? lerp(-900, -6600, Math.sin((u / 0.42) * Math.PI * 0.5)) : lerp(-6600, 5200, ((u - 0.42) / 0.58) ** 1.5), x = AX + side * (u < 0.42 ? 200 + 900 * (u / 0.42) ** 2 : lerp(1100, 1300 + 4300 * hash(i, 22), Math.sin(((u - 0.42) / 0.58) * Math.PI * 0.5)));
        g.circle([x, y], 380 + 1000 * u, { fill: look.cream, alpha: 0.36 * Math.sin(Math.PI * u) ** 0.8 });
      }
      const heap = range(41, (i) => { const x = lerp(-6500, 6500, i / 40); return [AX + x, 6150 - 520 * (1 - (x / 6700) ** 2) - 160 * hash(i, 23)]; }); g.poly([...heap, [AX + 6500, 6300], [AX - 6500, 6300]], { fill: g.linear([AX - 5000, 0], [AX + 5000, 0], [[0, shade(look.cream, -0.12)], [0.5, look.cream], [1, shade(look.cream, -0.16)]]), stroke: look.edge, width: 0.8 });
      const W = V.wall.filter((p) => p[1] > -2500 && p[1] < 5900), SLOPES = range(W.length - 1, (j) => j).filter((j) => Math.abs(W[j][1] - W[j + 1][1]) > 900 && (W[j][0] - AX) * (W[j + 1][0] - AX) > 0); if (!SLOPES.length) SLOPES.push(0); for (let i = 0; i < 260; i++) { const n = i % 3 ? SLOPES[i % SLOPES.length] : Math.floor(hash(i, 24) * (W.length - 1)), u = W[n], v = W[n + 1], [p, q] = u[1] > v[1] ? [u, v] : [v, u]; if ((p[0] - AX) * (q[0] - AX) < 0) continue; const k = hash(i, 25) ** 1.7, a = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; g.circle([a[0] + (a[0] < AX ? 1 : -1) * (180 + 420 * hash(i, 26) ** 2), a[1]], 40 + 70 * hash(i, 27), { fill: look.cream, alpha: 0.85 }); }
    });
    // the long iron spoon, let down through a brass cover
    const rod = [[AX - 900, -11600], [AX - 900, 1500], [AX - 760, 1900]]; g.line(rod, { stroke: look.edge, thick: 300 }).line(rod, { stroke: look.iron, thick: 210 }).line(rod.map(([x, y]) => [x - 45, y]), { stroke: shade(look.iron, 0.45), thick: 45 });
    g.circle([AX - 900, -12050], 470, { stroke: look.edge, thick: 270 }).circle([AX - 900, -12050], 470, { stroke: look.iron, thick: 180 });
    const bowl = [...range(21, (i) => { const a = Math.PI * (1 - i / 20); return [AX + 950 * Math.cos(a), 1750 + 800 * Math.sin(a)]; })];
    flame(g, { ...look, flame: mix(look.electron, look.cream, 0.2) }, [AX, 1950], 5600, { t, glow: 1, wide: 1.1 });
    g.poly(bowl, { fill: g.linear([AX - 950, 0], [AX + 950, 0], [[0, shade(look.iron, 0.25)], [1, shade(look.iron, -0.35)]]), stroke: look.edge, width: 1.3 }).ellipse([AX, 1750], 950, 150, { fill: shade(look.iron, -0.45), stroke: look.edge, width: 1.1 }).poly([[AX - 520, 1760], [AX - 430, 1380], [AX - 60, 1240], [AX + 380, 1340], [AX + 540, 1770]], { fill: mix(look.cream, look.flame, 0.35), stroke: look.edge, width: 1.1 });
    glass(g, look, V, { part: "front" });
    g.rect(AX - 2050, -9640, 4100, 420, { r: 90, fill: g.linear([AX - 2050, 0], [AX + 2050, 0], [[0, shade(look.brass, 0.1)], [0.25, shade(look.brass, 0.4)], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.3 });
  });
}

// ---- the crystal: ten ions along every edge, with our pair in the middle of its front, and the heap of salt it belongs to
const SIDE = 1860, GRAINS = [[-2650, 1100, 0], [2900, 1500, 0], [-700, 3500, 0], [1500, 3900, 0], [-3300, 3700, 0], [3900, 4000, 0], [-4900, 2300, 0], [5400, 2500, 0], [-1700, 3100, 1], [600, 3500, 1], [2800, 3500, 1], [-500, 3300, 2], [-2700, -1300, 0], [4500, -700, 0]];
/** One grain. Salt grows fastest along its edges, so a real cube often has faces that step down toward the middle. */
function grain(g, w, look, [x, y, z], h, turn, color, layer) {
  const c = Math.cos(turn), n = Math.sin(turn), at = (a, b, up) => w.p([x + (a * c - b * n) * h, y + (a * n + b * c) * h, z + up * h]);
  w.paint([x, y, z + h / 2], () => {
    for (const [N, f] of [[[0, 0, 1], (u, v) => at(u, -v, 1)], ...[0, 1, 2, 3].map((q) => { const a = (q * Math.PI) / 2, C = Math.cos(a), S = Math.sin(a); return [[S * c + C * n, S * n - C * c, 0], (u, v) => at(u * C + 0.5 * S, u * S - 0.5 * C, 0.5 - v)]; })]) {
      if (!w.faces(N)) continue; const tone = mix(shade(w.tone(N, color), 0.12), look.water, 0.04), steps = hash(x + y * 3 + z + N[0] * 7, 35) < 0.6 ? [[0.36, -0.03], [0.24, -0.06], [0.12, -0.1]] : [], sq = (k) => [f(-k, -k), f(k, -k), f(k, k), f(-k, k)];
      g.poly(sq(0.5), { fill: g.linear(f(-0.5, -0.5), f(0.5, 0.5), [[0, shade(tone, 0.3)], [1, tone]]), stroke: look.edge, width: 1.2 });
      for (const [k, d] of steps) { const p = sq(k); g.poly(p, { fill: shade(tone, d) }).line([p[3], p[0], p[1]], { stroke: shade(tone, -0.35), width: 1, alpha: 0.6 }).line([p[1], p[2], p[3]], { stroke: shade(tone, 0.6), width: 1, alpha: 0.9 }); }
      g.line([f(-0.48, 0.48), f(-0.48, -0.48), f(0.48, -0.48)], { stroke: look.cream, width: 1.4, alpha: 0.9 });
    }
  }, { layer });
}
function crystal(g, look, s, tall) {
  const turn = phase(s.heap, 0.42, 1), grown = s.grow + 0.5 * s.heap; // every ion is home before the crystal turns
  const fade = 1 - phase(s.grow, 0, 0.3); if (fade > 0) g.shadow([11, 20 + 47 * Math.cos(rad(s.pitch))], 87, 67 * lerp(0.42, 1.25, Math.sin(rad(s.pitch))), 0.4 * fade).shadow([TOUCH + 19, 119 * (0.24 + 0.72 * Math.cos(rad(s.pitch)))], 119 * 1.32, 119 * lerp(0.42, 1.28, Math.sin(rad(s.pitch))), 0.42 * fade);
  const w = space(g, { yaw: -26 * turn, pitch: 20 * turn, at: [0, 0], scale: 1 }), top = 4, floor = -5 * TOUCH - 93;
  if (s.heap > 0) GRAINS.forEach(([x, y, up], i) => {
    const late = 0.1 + 0.27 * ((x + 4900) / 10300) + 0.065 * up, q = phase(s.heap, late, late + 0.5), h = SIDE * (0.9 + 0.16 * hash(i, 31)), z = floor + up * SIDE * 0.98 + 8500 * (1 - q); if (q <= 0) return;
    if (!up && q > 0.6) w.shadow([x, y, floor], 1750, 1500, 0.42 * part(q, 0.6, 1));
    grain(g, w, look, [x, y, z], h, rad(up || i > 11 ? hash(i, 33) * 90 : -20 + 40 * hash(i, 33)), mix(look.cream, look.glass, 0.25 + 0.5 * hash(i, 32)), y < 0 ? 2 : 0);
  });
  if (s.heap > 0.05) w.shadow([93, 900, floor], 1600, 1500, 0.45 * part(s.heap, 0.05, 0.4));
  for (let i = -4; i <= 5; i++) for (let l = -5; l <= top; l++) for (let j = 0; j < 10; j++) {
    if (j && l < top && i > -4 && i < 5) continue; if (j && s.heap < 0.01) continue; // only the faces that can be seen
    const own = !j && !l && (i === 0 || i === 1), v = [i - 0.5, l, 0], D = Math.hypot(...v), late = Math.min(0.64, 0.115 * (D - 1.1) + 0.03 * hash(i * 31 + l * 7, 3) + (i < -2 ? 0.2 : 0) + (tall && (Math.abs(l) > 2 || i > 3 || (i > 2 && Math.abs(l) > 1)) ? 0.1 : 0)), q = !l && (i === 0 || i === 1) ? 1 : phase(grown, Math.max(0, late), Math.max(0, late) + 0.34); if (q <= 0) continue;
    // they come from above and below, clear of the words
    const from = [v[0] * 0.4, l || (i > 0 ? 1.2 : -1.2)], far = ((1 - q) * (tall ? 7600 : 8500)) / Math.hypot(...from), p = [i * TOUCH + from[0] * far, j * TOUCH, l * TOUCH + from[1] * far];
    w.paint(p, () => ball(g, look, mod(i + l + j, 2) ? "Cl-" : "Na+", w.p(p), 1, { sign: true, quiet: own ? 0 : 0.28 }), { layer: 1 });
  }
  w.done();
  pulls(g, look, s, 3);
}

export default {
  ask: "Sodium is a metal that explodes in water. Chlorine is a poison gas. How do they make the salt you eat?",
  live: true, still: 3,
  opening: { d: 640, q: 0, pitch: 58, auto: 0, tip: 1, rise: 0, arrows: 0, night: 0, lab: 1, grow: 0, heap: 0, tally: 0 },
  frame: [-190, -210, 980, 420], tall: [-180, -420, 960, 840],
  title: { set: { d: 400, q: 0.52, pitch: 37, rise: 12 }, frame: [-155, -205, 668, 380], tall: [-158, -445, 494, 625], room: [0.25, -0.02, 0.98, 0.76] },
  beats: [
    { say: "When a chemist lowers hot sodium into a flask of chlorine, it blazes yellow. The white smoke that settles on the glass is table salt.", at: "r", flood: "night", set: { night: 1 }, frame: [-9050, -10300, 14600, 20000], tall: [-8550, -12700, 14600, 22600], room: [0.13, 0, 0.71, 1] },
    { say: "Go in as far as two atoms. Sodium, in plum, has one loose electron in its outer layer. Chlorine, in green, has one gap, and it pulls hard.", at: "tl", frame: [-190, -170, 980, 350], tall: [-160, -665, 625, 835], room: undefined },
    { say: "The electron jumps, and sodium's empty outer layer drops away.", at: "r", set: { d: 400, q: 1.36, pitch: 50 }, frame: [-178, -128, 700, 560], tall: [-188, -458, 526, 905] },
    { say: "Count what sodium has left. Its nucleus holds eleven protons, each a plus. Only ten electrons remain, each a minus. One plus is left over. Chlorine now has one minus too many.", at: "l", set: { d: 235, q: 2, pitch: 64, tip: 0, tally: 1 }, frame: [-108, -92, 250, 190], tall: [-122, -110, 236, 230] },
    { say: "One electron changed hands, and now plus won't let go of minus.", size: "l", at: "tl", set: { d: TOUCH, q: 3, pitch: 64, tip: 0, arrows: 1 }, frame: [-90, -172, 420, 306], room: [0.2, 0.22, 1, 1], tall: [-90, -230, 420, 420] },
    { say: "That pull is the ionic bond, and it reaches out on every side. Each plus gathers minuses around it, and each minus gathers pluses. Atoms with a charge like this are called ions.", at: "l", set: { d: TOUCH, q: 3, pitch: 64, tip: 0, lab: 0, grow: 0.53 }, frame: [-480, -520, 1100, 1040], tall: [-440, -640, 1070, 1280], room: undefined },
    { say: "This cube has ten ions along each edge. A real grain of salt has about a million. None of them has a loose electron or a gap any more, so salt acts like neither the metal nor the gas. In small amounts we can eat it.", at: "tl", set: { d: TOUCH, q: 3, pitch: 64, tip: 0, lab: 0, grow: 1, heap: 1 }, frame: [-4700, -5700, 9600, 7300], tall: [-3300, -5900, 7000, 8000], room: [0.3, 0.12, 1, 1] },
  ],
  play: { say: "Slide the chlorine in and find the distance where the electron jumps. Then drag the two apart until sodium gets it back.", at: "tl", set: { d: 660, q: 0, pitch: 52, auto: 1, tip: 1, arrows: 1, lab: 0, grow: 0, heap: 0 }, frame: [-185, -230, 1050, 420], tall: [-160, -745, 680, 915], room: undefined },
  handles: [{ key: "d", min: TOUCH, max: 740, label: "Distance between the two atoms", value: (s) => { const q = stage(s), nm = (s.d / 658).toFixed(2), times = (JUMP / s.d) ** 2; return `${nm} nanometers apart. ${q <= 0 ? "Sodium still has its loose electron" : q < 1 ? "The electron is on its way to chlorine" : `The electron has jumped, and ${s.d <= TOUCH + 1 ? "the two touch. The" : "the"} pull is ${times < 9.5 ? times.toFixed(1) : Math.round(times)} times as strong as where it left`}`; }, from: 8, at: (s, env) => { const u = slope(s, env?.tall); return [s.d * u[0], s.d * u[1]]; }, drag: (p, s, env) => { const u = slope(s, env?.tall); return p[0] * u[0] + p[1] * u[1]; } }],
  strip: [0, 1, 3, 7],
  draw(g, raw, env) {
    const s = calm(raw), { look } = env, wide = (env.view[2] - env.view[0]) * (env.tall ? 1.7 : 1), out = part(Math.log(wide), Math.log(2600), Math.log(7000));
    if (s.night > 0) g.flood(look.night, { alpha: s.night });
    if (out > 0 && s.lab > 0) g.with({ alpha: out }, () => blaze(g, look, s, env, wide));
    if (out > 0.3 && s.lab > 0) g.circle(slope(s, env.tall).map((v) => (v * s.d) / 2), 760, { stroke: look.cream, width: 1.4, dash: [2, 5], alpha: clamp(out * 3 - 0.9) * s.night });
    if (s.grow > 0) crystal(g, look, s, env.tall); else pair(g, look, s, env);
    const tally = clamp(s.tally * 3 - 2); if (tally > 0 && !env.thumb) g.label("11 protons", [-68, 72], { size: 16, anchor: "end", alpha: tally, to: [-11, 21] }).label("10 electrons", [0, -76], { size: 16, anchor: "middle", alpha: tally });
  },
  notes: {
    answer: "Sodium gives chlorine the one loose electron in its outer layer. That leaves sodium with a positive charge and chlorine with a negative one, and opposite charges cling. Both now have full outer layers and nothing left to trade, so the violent metal and the poison gas have become calm, solid salt.",
    meet: [
      ["Table salt", "A pinch holds more ions than there are grains of sand on every beach on Earth."],
      ["Chalk cliffs and eggshell", "Both are calcium ions, each two electrons short, held by clusters of carbon and oxygen that carry the two extra."],
      ["Sports drinks", "The sodium on the label is this ion, without its loose electron. The metal itself would burn your tongue."],
      ["Baking soda", "It is sodium ions again, this time clinging to a different partner."],
    ],
    number: ["Half", "About how wide sodium still is once it has lost one electron. The whole outer layer goes with it."],
    wrong: ["Sodium gives up its electron because it wants a full layer.", "Atoms want nothing. Pulling the electron off sodium costs more energy than chlorine gives back by taking it. Once the two are about a millionth of a millimeter apart, the pull between plus and minus more than pays the difference."],
    about: { name: "Ionic bonding", wiki: "https://en.wikipedia.org/wiki/Ionic_bonding" }, see: ["electricity/static-charge", "chemistry/electron-shell", "chemistry/covalent-bond"],
  },
};
