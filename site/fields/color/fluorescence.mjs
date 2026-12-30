// Tonic water under an ultraviolet lamp. A molecule of quinine swallows a short wave, loses some of its energy by shaking, and gives back a longer one that the eye can see.
import { clamp, hash, lerp, phase, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade, alpha, wavelength } from "../../engine/color.mjs";
import { glowOn } from "./parts.mjs";

// ---- The three glowing liquids: how strongly each takes in light of a wavelength (0 to 1), how much of it is dissolved, and the wavelength it gives back.
const hill = (x, m, a, b = a) => Math.exp(-0.5 * ((x - m) / (x < m ? a : b)) ** 2);
const GLASS = [
  { x: -150, takes: () => 0, much: 0, gives: 455 }, // sparkling water
  { x: 0, takes: (n) => hill(n, 350, 26, 17), much: 1.35, gives: 455 }, // quinine: takes in most at 350, gives back around 450
  { x: 150, takes: (n) => hill(n, 490, 28, 13) + 0.3 * hill(n, 325, 40, 46), much: 3, gives: 522 }, // fluorescein
  { x: 300, takes: (n) => hill(n, 553, 24, 13) + 0.3 * hill(n, 350, 34, 34), much: 3, gives: 604 }, // rhodamine B
];
const HW = 58, TOP = -216, FULL = -180, FOOT = -17, FADE = 105; // a glass: half its width, its rim, the liquid's surface, the inside of its base
const TUBE = 252, WAVE = 0.28; // half the length of the lamp, and world units to a nanometer for the waves between lamp and glass
const tubeAt = (s, env) => s.tube - (env.tall ? 215 * s.dyes : 0); // on a phone the lamp hangs higher over the three glasses
const sees = (nm) => smooth((nm - 384) / 40); // how far a wavelength is into the visible
const rayColor = (look, nm) => mix(mix(wavelength(385), look.steel, 0.12), wavelength(nm), sees(nm));

// ---- Quinine, C20H24N2O2, atom by atom, one bond long = 1. The hydrogens are left out. The two joined rings are the part that glows.
const ATOMS = [["C", 0.866, -0.5], ["C", 0.866, 0.5], ["C", 0, 1], ["C", -0.866, 0.5], ["C", -0.866, -0.5], ["C", 0, -1], ["C", 1.732, 1], ["C", 2.598, 0.5], ["C", 2.598, -0.5], ["N", 1.732, -1],
  ["O", -1.732, 1], ["C", -2.598, 0.5], ["C", 1.732, 2], ["O", 0.866, 2.5], ["C", 2.598, 2.5], ["N", 3.5, 2.02], ["C", 4.42, 2.5], ["C", 4.42, 3.52], ["C", 3.5, 4.04], ["C", 2.598, 3.52], ["C", 3.86, 2.82], ["C", 3.2, 3.24], ["C", 5.3, 4.02], ["C", 6.16, 3.52]];
const BONDS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 6], [6, 7], [7, 8], [8, 9], [9, 0], [3, 10], [10, 11], [6, 12], [12, 13], [12, 14], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 14], [15, 20], [20, 21], [21, 18], [17, 22], [22, 23]];
const B = 2.7, M = [-2.3, -128], LANE = [-4.4, 7.6], LIP = M[1] - 5.6, NEAR = 0.0214, TRAIN = 26; // size of a bond, place of the molecule, the two waves beside each other, and their scale up close
const spot = ([, x, y]) => [M[0] + x * B, M[1] + y * B];
/** Water molecules around it, kept clear of the quinine and of the two waves. */
const WATER = (() => { const out = []; for (let i = 0; i < 900 && out.length < 40; i++) { const p = [lerp(-27, 50, hash(i, 1)), lerp(-176, -88, hash(i, 2))], big = 0.66 + 0.62 * hash(i, 9); if (ATOMS.some((a) => Math.hypot(spot(a)[0] - p[0], spot(a)[1] - p[1]) < 5.2) || (p[1] < LIP + 5 && LANE.some((x) => Math.abs(x - p[0]) < 5.4)) || out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 7)) continue; out.push([...p, hash(i, 3) * TAU, big]); } return out.sort((a, b) => a[3] - b[3]); })();
const jig = (i, t) => [Math.sin(t * 11 + i * 2.1) * 0.6 + Math.sin(t * 17.3 + i * 4.7) * 0.4, Math.cos(t * 12.7 + i * 3.3) * 0.6 + Math.sin(t * 19.1 + i * 1.3) * 0.4];

/** Brightness of the glow, a certain depth under the surface: what is left of the lamp's light there, times how much of it the liquid takes. */
const glowAt = (q, nm, depth, lamp) => { const a = q.much * q.takes(nm); return lamp * a * Math.exp((-a * depth) / FADE); };

function glass(g, look, q, x, s, env, lamp) {
  const { dark } = s, em = wavelength(q.gives), deep = mix(look.night, em, 0.1), rim = mix(look.edge, mix(look.steel, em, q.much ? 0.35 : 0), dark), ink = lerp(1, 0.62, dark), e = 9, pane = mix(shade(look.steel, -0.42), rim, dark);
  const v = (d) => Math.min(1, Math.sqrt(glowAt(q, s.nm, d, lamp))), lit = (k) => mix(mix(deep, em, smooth(k * 1.35)), look.cream, 0.62 * clamp((k - 0.42) / 0.58) ** 1.4), hot = v(0), all = range(6, (i) => v(i * 28)).reduce((a, b) => a + b, 0) / 6;
  const oval = (y, w, a = 0, b = TAU) => range(41, (i) => { const u = lerp(a, b, i / 40); return [x + w * Math.cos(u), y + e * (w / HW) * Math.sin(u)]; }), W = HW - 5, body = [...oval(FULL, W, Math.PI, 0).map(([px, py]) => [px, py]), ...oval(FOOT, W - 3, 0, Math.PI)];
  // what it does to the table: a soft shadow by day, a pool of its own light and a reflection by night
  if (dark < 1) g.with({ alpha: 1 - dark }, () => { // the sun is on the left. The water gathers its light into a bright streak inside the shadow
    g.shadow([x + 58, 9], HW * 1.95, 16, 0.42).shadow([x + 4, 0], HW * 1.1, 9, 0.6);
    g.with({ at: [x + 78, 9], scale: [1, 0.1] }, () => g.circle([0, 0], 66, { fill: g.radial([0, 0], 66, [[0, alpha(look.cream, 1)], [0.45, alpha(look.cream, 0.75)], [1, alpha(look.cream, 0)]]) }));
  });
  if (dark > 0) {
    const left = lamp * Math.exp((-q.much * q.takes(s.nm) * 165) / FADE) * sees(s.nm);
    g.with({ at: [x, 5], scale: [1, 0.17] }, () => g.circle([0, 0], HW * 2.3, { fill: g.radial([0, 0], HW * 2.3, [[0, alpha(em, 0.95 * all * dark)], [0.42, alpha(em, 0.6 * all * dark)], [0.7, alpha(em, 0.14 * all * dark)], [1, alpha(em, 0)]]), blend: "screen" }));
    if (left > 0.01) g.ellipse([x, 5], HW * 1.05, 11, { fill: alpha(wavelength(s.nm), 0.85 * left * dark) });
    range(5, (i) => { const w = HW - 2 - i * 5; g.poly([[x - w, 4], [x + w, 4], [x + w * 0.96, 170], [x - w * 0.96, 170]], { fill: g.linear([0, 4], [0, 170], [[0, alpha(em, 0.1 * all * dark)], [0.45, alpha(em, 0.045 * all * dark)], [1, alpha(em, 0)]]) }); });
    glowOn(g, [x, FULL + 60], 330, em, 0.55 * all * dark); glowOn(g, [x, FULL + 45], 170, em, 0.75 * all * dark);
  }
  // glass: walls and thick base
  const outer = [...oval(TOP, HW, Math.PI, 0), ...oval(-5, HW - 3, 0, Math.PI)], wall = (k) => g.linear([x - HW, 0], [x + HW, 0], [[0, alpha(pane, 0.6 * k)], [0.05, alpha(pane, 0.16 * k)], [0.12, alpha(pane, 0.03)], [0.88, alpha(pane, 0.03)], [0.95, alpha(pane, 0.18 * k)], [1, alpha(pane, 0.65 * k)]]);
  g.poly(outer, { fill: wall(lerp(1, 0.55, dark)) });
  if (dark < 1) {
    const wet = mix(look.steel, look.blue, 0.16), w = (k) => alpha(wet, k * (1 - dark));
    g.poly(body, { fill: g.linear([x - W, 0], [x + W, 0], [[0, w(0.72)], [0.09, w(0.36)], [0.4, w(0.2)], [0.7, w(0.16)], [0.9, w(0.36)], [1, w(0.74)]]) });
    // sunlight holds a little ultraviolet, so even by day tonic water has a faint blue skin. John Herschel wrote about it in 1845
    if (q.x === 0) g.poly(body, { fill: g.linear([0, FULL - 6], [0, FULL + 58], [[0, alpha(em, 0.24 * (1 - dark))], [0.35, alpha(em, 0.1 * (1 - dark))], [1, alpha(em, 0)]]) });
  }
  if (dark > 0) {
    const stops = range(12, (i) => { const u = i / 11; return [u, alpha(lit(v(u * 165)), dark * lerp(0.5, 1, hot))]; });
    g.poly(body, { fill: g.linear([0, FULL], [0, FOOT + 8], stops) });
    g.poly(body, { fill: g.linear([x - W, 0], [x + W, 0], [[0, alpha(deep, 0.42 * dark)], [0.12, alpha(deep, 0.06 * dark)], [0.3, alpha(deep, 0)], [0.8, alpha(deep, 0.02 * dark)], [1, alpha(deep, 0.5 * dark)]]) });
  }
  // the lamp's wave, going in and getting weaker as the liquid takes it
  if (s.wave > 0) {
    const y0 = s.tube + 13, L = s.nm * WAVE, a = q.much * q.takes(s.nm), end = lerp(y0, q.much ? FOOT + 4 : 6, s.wave), n = Math.ceil((end - y0) / 3), c = rayColor(look, s.nm);
    const pts = range(n + 1, (i) => { const y = lerp(y0, end, i / n), d = Math.max(0, y - FULL); return [x + 19 * Math.exp((-a * d) / FADE) * Math.min(1, (y - y0) / 20 + 0.001) * lerp(Math.sin((TAU * (y - y0)) / L), Math.sin((TAU * (y - y0)) / L - env.t * 2.6), s.flow), y]; });
    for (let i = 0; i < n; i += 4) { const y = pts[i][1], k = Math.exp((-a * Math.max(0, y - FULL)) / FADE); if (k > 0.03) g.line(pts.slice(i, i + 5), { stroke: c, thick: 5.2 * (0.35 + 0.65 * k), alpha: Math.min(1, k * 1.2), cap: k > 0.84 ? "round" : "butt" }); }
  }
  // bubbles, on their way up in both kinds of water
  // They rise in strings, each from one rough spot on the glass, and grow and pull apart on the way
  const seed = q.x / 10 + 40, fizz = (p, r, a, d) => { const c = mix(shade(look.steel, -0.62), mix(lit(v(d)), look.cream, 0.55), dark), k = a * lerp(1, 0.25 + 0.75 * all, dark); g.circle(p, r, { stroke: c, width: 1, alpha: 0.8 * k }); if (r > 1.2) g.circle([p[0] - r * 0.3, p[1] - r * 0.35], r * 0.28, { fill: look.cream, alpha: 0.85 * k }); };
  range(6, (j) => { const from = [x + 84 * ((j + 0.15 + 0.7 * hash(j, seed)) / 6 - 0.5), FOOT - 1 - (hash(j, seed + 1) > 0.6 ? 50 * hash(j, seed + 2) : 0)], pace = 0.05 + 0.035 * hash(j, seed + 3), n = 5 + Math.floor(3 * hash(j, seed + 4)); range(n, (i) => { const u = (i / n + hash(j, seed + 5) + env.t * pace) % 1, y = lerp(from[1], FULL + 4, u ** 1.35); fizz([from[0] + 2.2 * u * Math.sin(u * 13 + j * 2), y], 0.75 + 1.75 * u, smooth(u * 10) * smooth((1 - u) * 16), y - FULL); }); });
  range(9, (i) => { const u = lerp(0.12, 0.88, (i + 0.8 * hash(i, seed + 6)) / 9) * Math.PI; fizz([x + (W - 2) * Math.cos(u), FULL + (e - 1.6) * Math.sin(u)], 0.8 + 0.9 * hash(i, seed + 7), 0.8, 0); });
  // surface, rim, base, and the light along the left wall
  const face = dark > 0 ? mix(mix(look.ground, look.steel, 0.3), lit(Math.min(1, hot * 1.1)), dark) : mix(look.ground, look.steel, 0.3);
  g.poly(oval(FULL, W), { fill: alpha(face, 0.9), stroke: rim, width: 1, alpha: ink });
  g.poly([...oval(FOOT + 1, W - 3, Math.PI, 0), ...oval(-5, HW - 3, 0, Math.PI)], { fill: g.linear([x - HW, 0], [x + HW, 0], [[0, alpha(pane, 0.6)], [0.2, alpha(mix(look.cream, em, dark * 0.8), 0.5 * lerp(1.7, 0.15 + all, dark))], [0.45, alpha(pane, 0.2)], [0.8, alpha(mix(look.cream, em, dark * 0.8), 0.4 * lerp(1.7, 0.15 + all, dark))], [1, alpha(pane, 0.66)]]) });
  g.line([[x - HW, TOP], [x - HW + 3, -5]], { stroke: rim, width: 1.5, alpha: ink }).line([[x + HW, TOP], [x + HW - 3, -5]], { stroke: rim, width: 1.5, alpha: ink }).line(oval(-5, HW - 3, 0, Math.PI), { stroke: rim, width: 1.7, alpha: ink }).line(oval(FOOT, W - 3, 0, Math.PI), { stroke: rim, width: 0.9, alpha: ink * 0.7 });
  g.poly([oval(TOP, HW), oval(TOP, HW - 5).reverse()], { fill: alpha(mix(look.cream, rim, 0.3), 0.6), rule: "evenodd" }).line(oval(TOP, HW), { stroke: rim, width: 1.3, alpha: ink }).line(oval(TOP, HW - 5), { stroke: rim, width: 0.8, alpha: ink * 0.8 });
  g.line([[x - HW + 13, TOP + 26], [x - HW + 15, FOOT - 18]], { stroke: look.cream, thick: 5, alpha: (0.12 + 0.16 * all) * dark }).line([[x - HW + 21, TOP + 40], [x - HW + 22, -90]], { stroke: look.cream, thick: 1.8, alpha: (0.14 + 0.16 * all) * dark });
  // by day the window stands in the glass, bent round it, and a thin line of it runs down the far wall
  if (dark < 1) { const on = (u, y) => [x + (HW - 3) * u, y + 7 * Math.sqrt(1 - u * u)]; for (const [a, b] of [[-0.9, -0.79], [-0.765, -0.56]]) for (const [c, d] of [[-172, -128], [-124, -74]]) g.poly([...range(5, (i) => on(lerp(a, b, i / 4), c)), ...range(5, (i) => on(lerp(b, a, i / 4), d))], { fill: look.cream, alpha: 0.72 * (1 - dark) }); g.line([[x + HW - 10, TOP + 30], [x + HW - 12, FOOT - 22]], { stroke: look.cream, thick: 2.2, alpha: 0.75 * (1 - dark), cap: "round" }); }
}

/** A tube lamp in its holder, seen from the front. */
function lampTube(g, look, x, y, nm, on) {
  const c = rayColor(look, nm), tint = mix(shade(look.steel, -0.55), mix(c, look.cream, lerp(0.12, 0.5, sees(nm))), on), metal = shade(look.steel, -0.62), r = 11;
  g.poly([[x - TUBE - 26, y - 46], [x + TUBE + 26, y - 46], [x + TUBE + 10, y - 13], [x - TUBE - 10, y - 13]], { fill: g.linear([0, y - 46], [0, y - 13], [[0, shade(metal, 0.18)], [0.12, metal], [1, mix(metal, c, 0.35 * on)]]), stroke: look.edge, width: 1.3 });
  g.poly([[x - TUBE, y - r], [x + TUBE, y - r], [x + TUBE, y + r], [x - TUBE, y + r]], { fill: g.linear([0, y - r], [0, y + r], [[0, shade(tint, -0.25)], [0.4, shade(tint, 0.25)], [1, shade(tint, -0.3)]]), stroke: look.edge, width: 1.1 });
  for (const k of [-1, 1]) { const a = x + k * TUBE; g.rect(Math.min(a, a + k * 13), y - r - 1.5, 13, 2 * r + 3, { r: 2, fill: g.linear([0, y - r], [0, y + r], [[0, shade(look.steel, 0.1)], [0.35, shade(look.steel, -0.1)], [1, shade(look.steel, -0.6)]]), stroke: look.edge, width: 1.1 }).rect(Math.min(a + k * 13, a + k * 26), y - 20, 13, 38, { r: 2, fill: metal, stroke: look.edge, width: 1.1 }); }
}

const swell = (d) => smooth(d / 5) * smooth((TRAIN - d) / 5); // a wave train is soft at both ends
/** Part of a wave train beside the molecule. y0 is where its lower end is, and only what is above the molecule shows. */
function train(g, x, y0, nm, color, o = {}) {
  const L = nm * NEAR, pts = range(261, (i) => { const d = (i / 260) * TRAIN; return [x + 2.5 * swell(d) * Math.sin((TAU * d) / L + (o.run ?? 0)), y0 - d]; }).filter(([, y]) => y <= (o.to ?? LIP));
  if (pts.length > 2) g.line(pts, { stroke: color, thick: o.thick ?? 0.85, cap: "round", dash: o.dash, alpha: o.alpha });
}
function closeUp(g, look, s, env, z) {
  const uv = rayColor(look, 350), blue = wavelength(455), t = env.t, hot = s.shake, deep = mix(look.night, look.blue, 0.2);
  g.with({ alpha: z }, () => {
    g.flood(deep); glowOn(g, [M[0] + 2.4, M[1]], 46, look.blue, 0.5);
    // the water it floats in. The nearest molecules are knocked about the most
    WATER.forEach(([x, y, a, big], i) => { const far = Math.hypot(x - M[0] - 5, y - M[1] - 4), k = 0.12 + hot * 1.15 * Math.exp(-Math.max(0, far - 8) / 11), j = jig(i + 30, t), p = [x + j[0] * k, y + j[1] * k], turn = a + 0.25 * k * Math.sin(t * 9 + i); const dim = lerp(0.72, 0.12, clamp((big - 0.66) / 0.6)), ball = (c, r, col) => g.circle(c, r, { fill: g.radial([c[0] - 0.35 * r, c[1] - 0.4 * r], r * 1.5, [[0, mix(shade(col, 0.3), deep, dim)], [0.4, mix(col, deep, dim)], [1, mix(shade(col, -0.55), deep, dim)]]), stroke: mix(look.edge, deep, dim), width: 1 }); for (const u of [-0.912, 0.912]) ball([p[0] + big * 1.35 * Math.cos(turn + u), p[1] + big * 1.35 * Math.sin(turn + u)], 0.76 * big, look.cream); ball(p, 1.2 * big, look.red); });
    // the two waves
    if (s.trace > 0) { const y = lerp(LIP - TRAIN, LIP, s.trace); g.with({ clip: [[LANE[0] - 5, y - TRAIN], [LANE[0] + 5, y - TRAIN], [LANE[0] + 5, LIP], [LANE[0] - 5, LIP]].map(([a, b]) => [a, Math.min(b, LIP + 1)]) }, () => g.with({ clip: [[LANE[0] - 5, LIP - TRAIN * s.trace], [LANE[0] + 5, LIP - TRAIN * s.trace], [LANE[0] + 5, LIP + 1], [LANE[0] - 5, LIP + 1]] }, () => train(g, LANE[0], LIP, 350, uv, { alpha: 0.6, dash: [0.9, 0.8], thick: 0.6 }))); }
    train(g, LANE[0], lerp(LIP - 4.5, LIP + TRAIN + 1, s.hit), 350, uv, { run: t * 3 });
    // the cloud of electrons that the two rings share
    const pose = (t) => ATOMS.map((a, i) => { const p = spot(a), j = jig(i, t), k = 0.05 + 0.42 * hot; return [p[0] + j[0] * k, p[1] + j[1] * k]; }), at = pose(t), ring = [0, 5, 4, 3, 2, 1, 6, 7, 8, 9].map((i) => at[i]), full = clamp(s.full), c = mix(mix(look.blue, deep, 0.35), mix(uv, blue, s.cool), full);
    if (full > 0) glowOn(g, [M[0] + 2.3, M[1]], 17, c, 0.9 * full);
    range(12, (i) => g.poly(ring, { fill: c, stroke: c, thick: (lerp(5.4, 9.6, full) + 0.35 * full * Math.sin(t * 9)) * (1.12 - i * 0.075), join: "round", alpha: lerp(0.055, 0.115, full) }));
    train(g, LANE[1], lerp(LIP + TRAIN + 1, LIP, s.out), 450, mix(blue, look.cream, 0.18), { thick: 1.05 });
    // the molecule, and a trace of where it was a moment ago while it shakes
    const tone = (i) => { const k = ATOMS[i][0]; return k === "N" ? mix(look.blue, look.steel, 0.25) : k === "O" ? look.red : shade(look.steel, -0.36); };
    if (hot > 0.02) for (const [ago, a] of [[0.13, 0.16], [0.09, 0.22], [0.05, 0.3]]) g.with({ alpha: a * hot }, () => pose(t - ago).forEach((p, i) => g.circle(p, 1.08, { fill: shade(tone(i), 0.35) })));
    g.line(BONDS.map(([a, b]) => [at[a], at[b]]), { stroke: look.edge, thick: 1.12, cap: "butt" }).line(BONDS.map(([a, b]) => [at[a], at[b]]), { stroke: mix(look.steel, look.cream, 0.35), thick: 0.66, cap: "butt" });
    at.forEach((p, i) => { const col = tone(i), r = 1.08; g.circle(p, r, { fill: g.radial([p[0] - 0.35 * r, p[1] - 0.4 * r], r * 1.5, [[0, shade(col, 0.55)], [0.35, shade(col, 0.1)], [1, shade(col, -0.5)]]), stroke: look.edge, width: 1.3 }); });
    if (s.size > 0 && !env.thumb) for (const [x, nm, k] of [[LANE[0], 350, -1], [LANE[1], 450, 1]]) { // one wave, crest to crest
      const L = nm * NEAR, y1 = LIP - 1.25 * L, a = phase(s.size, k < 0 ? 0 : 0.35, k < 0 ? 0.6 : 1), px = x + k * 4, y2 = y1 - L; g.with({ alpha: a }, () => { g.line([[[px, y1], [px, y2]], [[px - 0.8, y1], [px + 0.8, y1]], [[px - 0.8, y2], [px + 0.8, y2]]], { stroke: look.ground, width: 1.3 }); g.label(nm + " nm", [px + k * 1.3, (y1 + y2) / 2 + 0.6], { size: 14, anchor: k < 0 ? "end" : "start", color: look.ground }); });
    }
  });
}

const UP = [-17, -166, 38, 52], UPT = [-17, -165, 36, 54];
export default {
  ask: "Why does tonic water glow blue under a lamp you can hardly see?",
  live: true, still: 0.7,
  opening: { dark: 1, tube: -470, lx: -75, on: 1, plain: 0, dyes: 0, nm: 365, wave: 0, flow: 0, hit: 0, full: 0, shake: 0, cool: 0, out: 0, trace: 0, size: 0 },
  frame: [-240, -250, 330, 290], tall: [-230, -320, 310, 390],
  title: { set: { plain: 1, tube: -292, lx: 110 }, flood: "night", frame: [-92, -334, 232, 356], tall: [-98, -345, 200, 385], room: [0.5, 0, 1, 1] },
  beats: [
    { say: "Two glasses stand in daylight. One holds sparkling water, the other tonic water. You can hardly tell them apart.", at: "r", set: { dark: 0, on: 0, tube: -900 }, frame: [-222, -238, 330, 282], tall: [-216, -290, 304, 350] },
    { say: "Switch to an\nultraviolet lamp, and\nthe tonic water\nglows blue.", size: "l", at: "br", flood: "night", set: { tube: -330 }, frame: [-262, -390, 380, 440], room: [0, 0, 0.66, 1], tall: [-235, -390, 320, 450] },
    { say: "Ultraviolet can't be seen, so it is drawn here in dull violet. It runs straight through the water. Something in the tonic water swallows it.", at: "l", flood: "night", set: { tube: -330, wave: 1, flow: 1 }, frame: [-218, -282, 286, 298], tall: [-216, -330, 288, 372] },
    { say: "Go in close. The molecule that swallows it is quinine, the stuff that makes tonic water bitter. It is drawn hundreds of times too big for the wave coming down.", at: "l", flood: "night", set: { tube: -330 }, frame: UP, tall: UPT },
    { say: "The molecule swallows the wave and starts to shake. The shaking passes into the water around it as a little heat.", at: "l", flood: "night", set: { tube: -330, hit: 1, full: 1, shake: 1 }, frame: [-12.5, -139, 30, 29], tall: [-12, -142, 29, 34] },
    { say: "The shaking used up some of the energy. Light with less energy has a longer wave: 450 nanometers instead of 350. That is long enough to see, and it is blue.", at: "l", flood: "night", set: { tube: -330, hit: 1, full: 0.3, cool: 1, shake: 0.12, out: 1, trace: 1, size: 1 }, frame: UP, tall: UPT },
    { say: "In the same ultraviolet, two other dyes give back green and orange. Each molecule shakes away its own share of the energy, and what is left comes back as light you can see.", at: "l", flood: "night", set: { tube: -330, lx: 150, plain: 1, dyes: 1 }, frame: [-80, -385, 460, 445], tall: [-72, -600, 444, 665] },
  ],
  play: { say: "Pull the wave longer until only one glass still glows, then until none does. A molecule can't swallow a wave much longer than the one it gives back.", at: "r", flood: "night", set: { lx: 150, plain: 1, dyes: 1, wave: 1, nm: 365 }, frame: [-80, -525, 460, 580], tall: [-72, -600, 444, 665] },
  handles: [{ key: "nm", min: 340, max: 680, label: "Length of the lamp's wave, in nanometers", from: 8, value: (s) => { const on = GLASS.slice(1).filter((q) => Math.sqrt(glowAt(q, s.nm, 0, 1)) > 0.3).map((q) => ({ 455: "blue", 522: "green", 604: "orange" })[q.gives]), n = s.nm; return `${Math.round(n)} nanometers, ${n < 390 ? "ultraviolet" : n < 430 ? "violet" : n < 490 ? "blue" : n < 565 ? "green" : n < 590 ? "yellow" : n < 625 ? "orange" : "red"}. ${on.length ? `Glowing: ${on.join(", ")}` : "Every glass is dark"}`; }, at: (s, env) => [19, tubeAt(s, env) + 13 + 1.25 * s.nm * WAVE], drag: ([, y], s, env) => (y - tubeAt(s, env) - 13) / (1.25 * WAVE) }],
  thumb: 0, strip: [2, 3, 6, 7],
  draw(g, pose, env) {
    const s = { ...pose, tube: tubeAt(pose, env) }, { look } = env, [x0, y0, x1, y1] = env.view, tall = y1 - y0, z = 1 - smooth((tall - 80) / 56), room = mix(look.night, look.blue, 0.05);
    g.flood(mix(look.ground, room, s.dark));
    if (z < 1) {
      const on = s.on * smooth((s.tube + 800) / 300), c = rayColor(look, s.nm), k = lerp(0.2, 0.34, sees(s.nm)) * on * s.dark;
      if (s.dark < 1) { const top = mix(look.ground, look.wood, 0.26), a = 1 - s.dark; g.rect(x0, -34, x1 - x0, y1 + 50, { fill: g.linear([0, -34], [0, 120], [[0, alpha(top, a)], [0.3, alpha(top, 0.6 * a)], [1, alpha(top, 0)]]) }).line([[x0, -34], [x1, -34]], { stroke: shade(top, -0.35), width: 1, alpha: 0.6 * a }); }
      if (s.dark > 0) { // the table top, then the haze under the lamp
        g.rect(x0, 0, x1 - x0, y1 + 10, { fill: g.linear([0, 0], [0, 220], [[0, alpha(mix(room, look.steel, 0.09), 0)], [0.14, alpha(mix(room, look.steel, 0.09), s.dark)], [1, alpha(room, s.dark)]]) });
        if (k > 0) range(5, (i) => { const w = 10 + i * 20; g.poly([[s.lx - TUBE, s.tube], [s.lx + TUBE, s.tube], [s.lx + TUBE + w, 14], [s.lx - TUBE - w, 14]], { fill: g.linear([0, s.tube], [0, 14], [[0, alpha(c, k * 0.4)], [0.45, alpha(c, k * 0.13)], [1, alpha(c, k * 0.04)]]), blend: "screen" }); });
        glowOn(g, [clamp(s.lx, x0, x1), s.tube], 230, c, 0.42 * on * s.dark);
      }
      const away = [lerp(0, -640, s.plain), 0, lerp(620, 0, s.dyes), lerp(740, 0, s.dyes)];
      GLASS.forEach((q, i) => q.x + away[i] > x0 - 230 && q.x + away[i] < x1 + 230 && glass(g, look, q, q.x + away[i], s, env, on));
      if (s.tube > y0 - 30) lampTube(g, look, s.lx, s.tube, s.nm, on);
    }
    if (z > 0) closeUp(g, look, s, env, z);
  },
  notes: {
    answer: "Tonic water contains quinine. A quinine molecule swallows ultraviolet light, which our eyes can't see, and shakes off part of its energy. What is left comes back out as light with less energy. Light with less energy has a longer wave, and this wave is long enough to see: it is blue. Taking in one light and giving back another right away is called fluorescence.",
    meet: [
      ["Money", "Hold a twenty-dollar bill under an ultraviolet lamp and a thread inside the paper glows green. A plain color copy has no such thread."],
      ["Scorpions", "Their shells glow blue-green under ultraviolet, so people who study them walk the desert at night with an ultraviolet flashlight."],
      ["White laundry", "Many detergents leave a dye on the cloth that turns ultraviolet from the sun into a little blue light. It makes white shirts look whiter."],
      ["The name", "In 1852 George Stokes named the effect after fluorite, a mineral that can glow this way."],
    ],
    number: ["22%", "The share of the energy that is lost when quinine takes in a wave of 350 nanometers and gives back one of 450."],
    wrong: ["Things under a black light glow because they reflect it.", "A mirror under the same lamp shows only its dim violet. The glow is new light, made in the thing itself, in a color the lamp never sent."],
    about: { name: "Fluorescence", wiki: "https://en.wikipedia.org/wiki/Fluorescence" }, see: ["chemistry/electron-shell", "optics/cone-cells", "color/glowing-heat", "color/pigment"],
  },
};
