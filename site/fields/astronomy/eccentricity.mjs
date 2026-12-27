import { add, clamp, lerp, mod, rad, range, smooth, solve, sub, unit, upto, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, turned } from "../../engine/solid.mjs";
import { comet, earth, planet, sun } from "./parts.mjs";
import { A, STEP, center, loupe, on, step, table, top, view, wide } from "./_table.mjs";
import { calm } from "./_calm.mjs";

// A string of length 2 x A tied to two pins draws an oval 2 x A long, however far apart the pins are. _table.mjs holds the brass table.
const Z = 20, LAP = 16, AU = A / 17.834; // AU only for Halley's Comet, whose oval is 2 x 17.834 AU long
/** Where a planet is after a share of its year, by Kepler's rule. */
const kepler = (e, u) => { const M = (u - Math.floor(u)) * TAU; return solve((E) => E - e * Math.sin(E) - M, 0, TAU, 40); };
const SUN = Math.log(27), TRUE = Math.log((0.6957 / 149.598) * A); // the Sun's radius: far too big, then true to an oval as long as Earth's
const FLAT = { frame: [-326, -350, 652, 668], tall: [-108, -330, 434, 660], tallRoom: [0.05, 0.06, 0.95, 0.84] };
/** How much narrower than a circle the path is, in percent. */
const thinner = (e) => { const p = 100 * (1 - Math.sqrt(1 - e * e)); return p < 9.5 ? +p.toFixed(1) : Math.round(p); };

const study = {
  ask: "Planets travel in ovals. Why do their orbits look like circles?",
  live: true, still: 2.6,
  // world and halley count past 1: 0 has yet to come, 1 is here, 2 has gone, 3 is here again
  opening: { e: 0.6, yaw: 0, turn: 0, pitch: 90, near: 0, rise: 0, E: 415, done: 360, pen: 0, string: 0, pins: 0, circle: 0, table: 1, sun: 1, size: SUN, world: 1, ruler: 0, off: 0, thin: 0, ladder: 0, loupe: 0, halley: 0, steps: 0, sky: 1 },
  frame: [-60, -150, 420, 260], tall: [-60, -240, 420, 420],
  title: { set: { pitch: 38, yaw: -16, rise: 1, E: -52, done: 146, pen: 1, string: 1, pins: 1, world: 0, table: 0 }, at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [-322, -270, 690, 431], tall: [-208, -590, 486, 1052] },
  beats: [
    { say: "Tie a string to two pins, pull it tight with a pencil, and let the string guide the pencil around.", at: "tl", room: [0, 0, 1, 1], set: { e: 0, pitch: 34, yaw: -24, rise: 0.6, E: -34, done: 50, pen: 1, string: 1, pins: 1, sun: 0, world: 0, table: 0, sky: 0.4 }, frame: [-100, -160, 530, 331], tall: [-52, -290, 372, 640] },
    { say: "With the pins side by side it draws a circle. Move the pins apart, and the same string draws an oval.", at: "r", set: { pen: 1, string: 1, pins: 1, circle: 1, sun: 0, world: 0, table: 0, sky: 0.4 }, frame: FLAT.frame, tall: [-316, -360, 640, 720] },
    { say: "A planet's path is an oval like this, narrower than a full circle by the two red parts. The Sun is at one pin, off to one side. At the other pin there is nothing.", at: "bl", set: { pitch: 46, yaw: 24, turn: 40, rise: 1, pins: 1 }, frame: [-322, -262, 644, 500], tall: [-250, -330, 500, 660] },
    { say: "Eccentricity says how far off center the Sun is. Measure from the middle to the Sun, and compare that with half the length of the oval. Here it is 0.6.", at: "l", set: { ruler: 1, off: 1 }, frame: [-34, -170, 372, 340], tall: [-40, -260, 380, 480] },
    { say: "The most stretched path of the Sun's planets still looks like a circle.", size: "l", at: "r", set: { e: 0.2056, ruler: 1, off: 1, thin: 1 }, ...FLAT },
    { say: "This is Mercury's path, at 0.2. Think of half the string as a ladder against a wall. Pull its foot out by a fifth of its length, and its top drops by only a fiftieth.", at: "l", room: [0, 0, 1, 1], set: { e: 0.2056, E: 450, pen: 1, string: 1, pins: 1, world: 2, off: 1, ladder: 1, size: Math.log(17) }, frame: [-585, -365, 702, 439], tall: [-120, -350, 250, 400] },
    { say: "Earth's is less than 0.02, and its path looks like a perfect circle. To scale, the Sun is a speck. Through the glass, it is off center by less than two of its own widths.", at: "r", set: { e: 0.0167, E: 450, size: TRUE, loupe: 1, world: 3 }, frame: FLAT.frame, tall: [-196, -330, 400, 660] },
    { say: "Halley's Comet is at 0.97. It drops in past Earth's path, climbs out beyond Neptune's, and takes about 76 years to come back.", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { e: 0.96714, yaw: -76, turn: -14, pitch: 34, near: 1 / 520, E: 450, size: Math.log(5.4), world: 4, halley: 1 }, frame: [-745, -262, 1044, 653], tall: [-200, -270, 400, 866] },
    { say: "Here the Sun moves off center in equal steps. The first step hardly changes the shape, and none of the Sun's planets goes even that far.", at: "r", set: { e: 0.96714, E: 450, world: 4, halley: 2, steps: 1, ruler: 1, size: Math.log(17) }, ...FLAT },
  ],
  play: { say: "Slide the Sun out until the path is 10% narrower than a circle. Guess first how far.", at: "r", set: { e: 0.12, world: 5, steps: 0, ruler: 1, off: 1, thin: 1, size: Math.log(22) }, ...FLAT },
  handles: [{ key: "e", min: 0, max: 0.95, label: "Eccentricity", value: (s) => `The Sun is ${s.e.toFixed(2)} of the way out, and the path is ${thinner(s.e)} percent narrower than a circle`, from: 10, at: (s) => [A * s.e, 0] }],
  thumb: 3, strip: [2, 4, 6, 9],
  draw(g, s, env) {
    const { look, t } = env, px = g.px, e = clamp(s.e, 0, 0.99), c = A * e, b = wide(e), v = view(g, { yaw: s.yaw + (env.tall ? s.turn : 0), pitch: s.pitch + (env.tall ? s.rise * 20 : 0), near: s.near }), w = v.w, at = (x, y, z = 0) => v.p([x, y, z]);
    const E = rad(s.E), here = on(e, E), hub = Math.max(c, 7), year = kepler(e, t / LAP), gone = mod(s.world, 2) - 1, ball = Math.exp(s.size), S = [c, 0, 0];
    g.glow(at(0, 0), A * 1.7, look.sea, 0.34); calm(g, look, study, { t, n: 190, alpha: s.sky });
    if (s.table < 1) chalk(g, look, w, e, E, s, env);
    table(g, look, v, { e, k: s.table, steps: s.steps, trail: s.steps > 0 || s.halley > 0.02 && s.halley < 1.98 ? null : gone === 0 ? year : null });
    if (s.halley > 0 && s.halley < 2) neighbors(g, look, v, c, 1 - Math.abs(s.halley - 1), px);
    if (s.ruler > 0) { ruler(g, w, look, s.ruler); if (env.hands) w.label(e.toFixed(2), [c, -73, 0], { shift: [0, 18], size: 19, bold: true, color: look.light, alpha: s.ruler, halo: DEEP(look) }); }
    if (s.off > 0) offset(g, look, at, c, s.off, px);
    if (s.thin > 0) gap(g, look, at, b, `${thinner(e)}% narrower`, s.thin, px);
    if (s.table > 0.5 && s.pins > 0 && s.pitch < 80) dim(g, look, v, [-c, 0, 0], S, 5, 170, s.pins);
    if (s.pins > 0) for (const x of [-hub, hub]) pin(g, w, look, x, clamp(s.pins * 3 - 2), s.table < 0.5);
    // the pencil is lifted away along its own length, and the string runs back to its pins
    const pen = { lean: 40, az: lerp(-24 + 8 * Math.sin(E), 12, smooth(s.ladder)) }, turn = [["y", pen.lean], ["z", pen.az]], lift = turned([0, 0, 900 * (1 - s.pen) ** 1.4], turn), touch = add3(here, turned([0, 0, ((1 - s.ladder) * Z) / Math.cos(rad(pen.lean))], turn));
    if (s.string > 0) string(g, w, look, hub, touch, s.string);
    if (s.pen > 0) pencil(g, w, look, add3(here, lift), pen, clamp(s.pen * 6));
    if (s.sun > 0 && s.steps <= 0) { const up = s.table < 0.5 && s.pen > 0.5 && s.pitch < 80 ? 46 : ball * 0.8; if (s.pen > 0.5 && s.table < 0.5) sun(w, look, { at: [c, 0, up + 700 * (1 - s.sun)], r: ball, layer: 3.5, shine: 0.8 }); else { w.done(); solid(v, [c, 0, up + 500 * (1 - s.sun) ** 1.3], (o, q) => sun(o, look, { at: q, r: ball, shine: s.halley > 0 && s.halley < 2 ? 1.5 : 0.8, alpha: clamp(s.sun * 4) })); } }
    w.done();
    if (s.steps > 0) { const u = smooth(clamp(s.steps * 2.5)), lone = s.halley > 0 && s.halley < 2 ? 1.5 : 0.8; STEP.forEach((_, i) => { const x = A * step(e, i, s.steps); solid(v, [x, 0, lerp(ball * 0.8, 12, u)], (o, q) => sun(o, look, { at: q, r: ball, shine: lerp(i ? 0 : lone, 0.7, u), flares: 0, spots: 0 })); }); } // five Suns part from one, so they start with the light of one
    if (Math.abs(gone) < 1 && s.steps < 1) { const E1 = year, q0 = on(e, E1, 3), d = unit([-A * Math.sin(E1), b * Math.cos(E1)]), q = [q0[0] + d[0] * gone * 900, q0[1] + d[1] * gone * 900, 0], home = s.loupe > 0.02, r = home ? 21 : 17; if (s.pitch < 80) dim(g, look, v, q, S, r * 0.9, r * 5, 1 - Math.abs(gone)); solid(v, [q[0], q[1], r * 0.8], (o, p) => (home ? earth(o, look, { at: p, r, sun: S, spin: t * 12, night: 0.75 }) : planet(o, look, { kind: "mercury", at: p, r, sun: S, night: 0.8 }))); }
    if (s.halley > 0 && s.halley < 2) halley(g, look, v, e, s.halley, S);
    if (s.ladder > 0) ladder(g, look, at, c, b, s.ladder, px);
    if (s.loupe > 0) { const m = add(at(c / 2, 0), [760 * (1 - s.loupe), 560 * (1 - s.loupe)]); loupe(g, look, m, 165, top(v), () => center(g, look, m, e, Math.exp(TRUE), 38)); }
  },
  notes: {
    answer: "They are ovals, but only slightly stretched ones. A small stretch moves the Sun off center long before the shape looks squashed. Eccentricity measures that shift: 0 is a circle, and a number close to 1 is long and thin. Even Mercury, the most stretched of the Sun's planets, is only 0.21.",
    meet: [["Early January", "Earth is about 5 million kilometers closer to the Sun than it is in early July. Hardly anyone notices."], ["A big full Moon", "The Moon's path is at 0.055. A full Moon at its nearest looks up to 14 percent wider than one at its farthest."], ["Noon on Mercury", "Sunlight there is more than twice as strong when Mercury is nearest the Sun as when it is farthest."], ["Kidney stones", "Some hospital machines set off a shock wave where one pin of an oval mirror would be. It gathers again at the other pin, where the stone is, and breaks it."]],
    number: ["0.0167", "The eccentricity of Earth's path. Draw it one meter long, and it would be narrower than a circle by about a seventh of a millimeter."],
    wrong: ["Earth is closest to the Sun in summer.", "It is closest in early January, in the middle of the northern winter. The distance changes by only about 3 percent. The tilt of Earth makes the seasons."],
    about: { name: "Orbital eccentricity", wiki: "https://en.wikipedia.org/wiki/Orbital_eccentricity" }, see: ["mathematics/parabola", "spaceflight/orbit"],
  },
};
export default study;

const cast = ([x, y, z]) => [x + 0.62 * z, y + 0.5 * z, 0]; // where the shadow of a point falls: light comes from the left, in front
/** A brass pin pushed into the page. */
function pin(g, w, look, x, k, dark) {
  if (dark) w.paint([x, 0, 0], () => { const a = w.p([x, 0, 0]), b = w.p(cast([x, 0, 42])); g.line([a, add(b, unit(sub(a, b)), 11)], { stroke: look.shadow, thick: 5, alpha: 0.6 * k, cap: "butt" }).circle(b, 11, { fill: look.shadow, alpha: 0.6 * k }).circle(a, 5, { fill: look.shadow, alpha: 0.8 * k }); }, { layer: 0 });
  w.cylinder({ at: [x, 0, 0], r: 2.6, h: 40, n: 20, color: shade(look.brass, 0.1), alpha: k, layer: 1 });
  w.lathe({ at: [x, 0, 0], profile: [[3, 35], [10.5, 36.5], [11.5, 40], [11, 45], [8, 50], [4, 52.4], [0.01, 53]], n: 40, color: look.brass, gloss: 0.9, creases: [1], alpha: k, layer: 3 });
}
/** The string: tied to both pins, held tight at q. k is how much of it has been run out. */
function string(g, w, look, c, q, k) {
  const ends = [[-c, 0, Z], [c, 0, Z]], flat = clamp(w.eye[2], 0.3, 1), run = (o) => upto([ends[0], q, ends[1]].map((p) => w.p(o ? cast(p) : p)), k);
  w.paint([0, 0, 0], () => g.line(run(true), { stroke: look.shadow, thick: 4, alpha: 0.5 }), { layer: 0 });
  w.paint([0, 0, Z], () => { g.cord(run(false), 3.4, look.cream, { twist: 5.5, light: 0.2 }); ends.forEach((p, i) => { if (k > i * 0.99) for (const dz of [-3, -0.6, 1.8]) { const m = w.p(add3(p, [0, 0, dz])); g.ellipse(m, 4.6, 4.6 * flat, { stroke: look.edge, thick: 3.1 }).ellipse(m, 4.6, 4.6 * flat, { stroke: look.cream, thick: 2.2 }); } }); }, { layer: 2 });
}
/** A six-sided pencil standing on its point at p. */
function pencil(g, w, look, p, { lean, az }, k) {
  const turn = [["z", 14], ["y", lean], ["z", az]], tip = (z) => add3(p, turned([0, 0, z], turn)), o = { at: p, turn, alpha: k }, paint = mix(look.sea, look.ground, 0.12);
  w.paint(p, () => { const L = 330, n = [0.63, -0.78]; const a = cast(tip(0)), m = cast(tip(34)), z = cast(tip(L)), s = (q, r) => w.p([q[0] + n[0] * r, q[1] + n[1] * r, 0]); g.poly([w.p(a), s(m, 11), s(z, 11), s(z, -11), s(m, -11)], { fill: look.shadow, alpha: 0.5 * k }); }, { layer: 0 });
  w.lathe({ ...o, profile: [[0.01, 0], [2.6, 7]], n: 24, color: look.cream, layer: 5 });
  w.lathe({ ...o, profile: [[2.6, 7], [11.6, 40]], n: 36, color: mix(look.brass, look.cream, 0.5), gloss: 0.1, layer: 5.1 });
  w.lathe({ ...o, profile: [[12, 38], [12.4, 42], [12.4, 296]], n: 6, color: paint, gloss: 0.5, layer: 5.2 });
  w.lathe({ ...o, profile: [[13, 296], [13, 300], [13, 304], [13, 322], [13, 326], [13, 330], [0.01, 330]], n: 40, color: look.brass, gloss: 0.8, creases: [1, 2, 3, 4, 5], layer: 5.3 });
  w.lathe({ ...o, profile: [[11.6, 330], [11.6, 343], [9.4, 349], [5, 351], [0.01, 351.4]], n: 40, color: mix(look.rust, look.cream, 0.5), gloss: 0.1, layer: 5.4 });
}
/** A brass ruler from the middle (0) to the end of the oval (1). */
function ruler(g, w, look, k) {
  const ink = look.edge;
  w.box({ at: [A / 2, -56, 0], size: [A + 30, 34, 4], color: look.brass, alpha: k, layer: 1 });
  w.decal([0, -39, 4.1], [1, 0, 0], [0, -1, 0], () => g.with({ alpha: k }, () => {
    g.line([[-15, 1.6], [A + 15, 1.6]], { stroke: shade(look.brass, 0.6), width: 1, alpha: 0.8 });
    for (const [every, len, wd] of [[3, 5, 0.7], [15, 8, 0.9], [30, 11.5, 1.2]]) g.line(range(A / every + 1, (i) => [[i * every, 0], [i * every, len]]), { stroke: ink, width: wd, alpha: 0.9, cap: "butt" });
    for (let i = 0; i <= 10; i++) g.type(i === 0 ? "0" : i === 10 ? "1" : `0.${i}`, [i * 30, 22.5], 13, { fill: ink, weight: 600 });
  }), { layer: 1.1 });
}
/** From the middle of the oval to the Sun: the one distance that matters. */
function offset(g, look, at, c, k, px) {
  const r = 6 * px; g.line([[at(-r, 0), at(r, 0)], [at(0, -r), at(0, r)]], { stroke: look.cream, width: 1.6, alpha: k }).circle(at(0, 0), r * 1.7, { stroke: look.cream, width: 1.2, alpha: k });
  g.line([at(Math.min(c, r * 1.7), 0), at(c, 0)], { stroke: look.rust, width: 4, alpha: k, cap: "butt" });
}
/** Point out what the oval leaves out of the circle, straight above its middle. The label sits in the red as soon as it fits. */
function gap(g, look, at, b, text, k, px, x = 0) {
  const color = shade(look.rust, 0.5), q = at(x, (A + b) / 2), u = smooth(clamp((A - b) / px / 30 - 2.2)), low = add(at(x, b), [x ? -20 * px : 0, 66 * px]), t = low.map((v, i) => lerp(v, q[i], u)), end = add(t, [0, -14 * px]);
  if (u < 1) g.line([q, end], { stroke: look.edge, width: 4, alpha: 0.5 * k * (1 - u) }).line([q, end], { stroke: color, width: 1.8, alpha: k * (1 - u) }).dot(q, 4, color, { alpha: k * (1 - u), stroke: look.edge, width: 1 });
  g.label(text, t, { size: 17, bold: true, color: mix(color, look.cream, 0.5 * u), alpha: k, halo: mix(DEEP(look), mix(look.ground, look.rust, 0.5), u), anchor: x ? "end" : "middle" });
}
/** Half the string as a ladder: straight up when its foot is in the middle, then with its foot at the pin. */
function ladder(g, look, at, c, b, k, px) {
  g.line([at(0, 0), at(0, A)], { stroke: look.cream, width: 1.6, dash: [3, 6], alpha: 0.9 * k });
  g.label("a fifth out", add(at(0, 0), [-4 * px, 32 * px]), { size: 17, bold: true, halo: DEEP(look), anchor: "start", color: shade(look.rust, 0.5), alpha: k });
  gap(g, look, at, b, "a fiftieth down", k, px, -14);
}
const DEEP = (look) => mix(look.ground, look.sea, 0.2); // a halo close to the blue enamel
/** Draw a solid thing standing on the table at q. */
const solid = (v, q, draw) => { const o = v.at(q); draw(o, q); o.done(); };
/** The long shadow of something standing on the table, thrown away from the Sun. */
function dim(g, look, v, q, S, r, L, k) {
  const d = unit([q[0] - S[0], q[1] - S[1]]), n = [-d[1], d[0]], at = (u, s) => v.p([q[0] + d[0] * u * L + n[0] * s * r * (1 + u * 0.9), q[1] + d[1] * u * L + n[1] * s * r * (1 + u * 0.9), 0]);
  g.with({ clip: top(v) }, () => g.poly([at(0, -1), at(1, -1), at(1, 1), at(0, 1)], { fill: g.linear(at(0, 0), at(1, 0), [[0, alpha(look.shadow, 0.66 * k)], [0.4, alpha(look.shadow, 0.34 * k)], [1, alpha(look.shadow, 0)]]) }));
}
/** The pencil's line, the full circle it falls short of, and the part in between. */
function chalk(g, look, w, e, E, s, env) {
  const path = (k, a, z, n = 220) => range(n + 1, (i) => w.p(on(k, lerp(a, z, i / n)))), b = wide(e), warm = mix(look.cream, look.light, 0.4);
  if (s.circle > 0) {
    const cut = range(97, (i) => (i - 48) * 6.2).flatMap((y) => { const out = Math.sqrt(Math.max(0, A * A - y * y)), inn = Math.abs(y) < b ? A * Math.sqrt(1 - (y / b) ** 2) : 0; return out - inn < 2 ? [] : inn > 0 ? [[[-out, y], [-inn, y]], [[inn, y], [out, y]]] : [[[-out, y], [out, y]]]; });
    g.line(cut.map((l) => l.map(w.p)), { stroke: look.rust, width: 1.2, alpha: 0.75 * s.circle, cap: "butt" }).line(path(0, 0, TAU), { stroke: look.cream, width: 1.4, alpha: 0.75 * s.circle });
  }
  const run = path(e, E - rad(Math.min(360, s.done + 170 * (env.tall ? s.rise : 0))), E);
  g.line(run, { stroke: warm, width: 3, alpha: 0.95, cap: "butt" }).line(run, { stroke: look.ground, width: 1.1, dash: [1, 4], alpha: 0.35, cap: "butt" });
}
/** The paths of Earth and Neptune, laid into the table to the same scale as the comet's. */
function neighbors(g, look, v, c, k, px) {
  const arc = (r, a, z) => range(121, (i) => { const f = lerp(a, z, i / 120); return [c + r * Math.cos(f), r * Math.sin(f), 0]; }), R = 30.07 * AU, half = Math.acos(clamp((c * c + R * R - A * A) / (2 * c * R), -1, 1)) * k, sea = shade(look.sea, 0.2);
  const far = arc(R, Math.PI - half, Math.PI + half).map(v.p), near = arc(AU, -Math.PI * k, Math.PI * k).map(v.p);
  g.line(far, { stroke: look.edge, width: 6, alpha: 0.7, cap: "butt" }).line(far, { stroke: sea, width: 3.6, cap: "butt" }).line(near, { stroke: look.edge, width: 5, alpha: 0.6 }).line(near, { stroke: sea, width: 2.8 });
  const f = Math.PI - half * 0.55, n = [c + R * Math.cos(f), R * Math.sin(f), 0], q = v.p(n), r = 11 * v.f(n);
  g.circle(q, r, { fill: g.radial(q, r * 1.5, [[0, shade(look.sea, 0.45)], [0.6, look.sea], [1, shade(look.sea, -0.5)]], add(q, [r * 0.35, r * 0.3])), stroke: look.edge, width: 1.2, alpha: clamp(k * 3 - 2) });
  const o = { size: 16, bold: true, color: mix(look.sea, look.cream, 0.72), alpha: clamp(k * 3 - 2), halo: mix(look.shadow, look.rust, 0.42) };
  g.label("Neptune's path", add(q, [r + 8 * px, r + 14 * px]), { ...o, anchor: "middle" }).label("Earth's path", add(v.p([c, -AU, 0]), [-14 * px, 12 * px]), { ...o, anchor: "end" });
}
/** The comet comes in from the far end, swings around the Sun, and goes back out. Its tail grows as it warms. */
function halley(g, look, v, e, k, S) {
  const E = rad(k < 1 ? lerp(-172, -20, k) : lerp(-20, 172, k - 1)), q = on(e, E, 3), far = Math.hypot(q[0] - S[0], q[1]), warm = clamp(46 / far) ** 1.2;
  solid(v, q, (o) => comet(o, look, { at: q, r: lerp(2.6, 7.5, warm), tail: 15 + 175 * warm, sun: S, v: [-A * Math.sin(E), wide(e) * Math.cos(E), 0], alpha: clamp(Math.min(k, 2 - k) * 8) }));
}
