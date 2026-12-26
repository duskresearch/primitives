import SKYLOOK from "./look.mjs";
import { TAU, add, clamp, deg, hash, lerp, mod, phase, rad, range } from "../../engine/math.mjs";
import { alpha as seen, mix, shade } from "../../engine/color.mjs";
import { add3, space, turned, unit3 } from "../../engine/solid.mjs";
import { TILT, earth, facing, latitude, starfield, sunbeam } from "./parts.mjs";

// A garden at 45 degrees north, always at noon. `over` is the latitude the Sun stands over: 23.4 in June, -23.4 in December. Everything else follows from it.
// `out` takes the camera from the garden (0, up is up) to the whole Earth (1, the light comes in level).
// In the garden x runs north, away from the noon Sun, y runs west to the fence and z is up. One square of lawn is Q across, the shaft of light 2Q.
const JUNE = TILT, DEC = -TILT, R = 680, LA = 45, LON = -62, Q = 40, A = Q, GAP = 3.7, XC = -20, Y0 = -60, bare = { look: SKYLOOK };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const squares = (s) => (4 / Math.sin(rad(height(s.over)))).toFixed(1), height = (over, south) => LA + (south ? -over : over);
/** Where everything stands. The Earth's axis leans to the right and never moves. The Sun goes around: left in December, past us in March, right in June. */
function scene(s) {
  const T = rad(TILT), c = clamp(-Math.sin(rad(s.over)) / Math.sin(T), -1, 1), S = [-c, -Math.sqrt(1 - c * c), 0], axis = [Math.sin(T), 0, Math.cos(T)], noon = unit3(add3(S, axis, -dot3(S, axis)));
  // each garden's own three axes: away from the noon Sun, along the fence, and up
  const own = (la) => { const k = Math.sign(la), si = Math.sin(rad(la)), co = Math.cos(rad(la)), n = [0, 1, 2].map((i) => noon[i] * co + axis[i] * si), x = [0, 1, 2].map((i) => k * (axis[i] * co - noon[i] * si)); return [x, cross(n, x).map((v) => v * k), n]; }, home = own(LA);
  // close to the garden, up is up. As we draw back in December the view leans over until the light comes in level
  const up = s.out < 0.001 ? (v) => home.map((e) => dot3(e, v)) : (v) => turned(v, [["y", (1 - s.out) * height(DEC)]]), sunward = up(S), pole = up(axis), sink = -640 * (1 - phase(s.out, 0, 0.8)), at = up(home[2]).map((v) => v * sink);
  const garden = (la) => { const [X, Y, Z] = own(la).map(up), c = Z.map((v, i) => v * (R + 14) + (la < 0 ? at[i] : 0)); return { X, Y, Z, c, T: ([x, y, z = 0]) => [0, 1, 2].map((i) => c[i] + X[i] * x + Y[i] * y + Z[i] * z), h: rad(height(s.over, la < 0)) }; };
  const E = { at, r: R, tilt: deg(Math.acos(clamp(pole[2], -1, 1))), lean: deg(Math.atan2(pole[1], pole[0])), sun: sunward.map((v) => v * 1e6) }, N = garden(LA); E.spin = facing(E, LON, E.sun);
  return { E, N, S: garden(-LA), sunward, mid: N.c.map((v) => v * (1 - s.out)) };
}
const view = (s, g, q) => { const o = { yaw: s.yaw, pitch: s.pitch }, m = space(g ?? bare, o).p(q.mid); return space(g ?? bare, { ...o, at: [-m[0], -m[1]] }); };
const wide = { yaw: 26, pitch: 27 }, near = { yaw: 14, pitch: 12, one: 1 };

export default {
  ask: "Earth is closest to the Sun in early January. Why is January so cold in the north?",
  live: true, still: 0,
  opening: { over: JUNE, out: 0, one: 0, south: 0, count: 0, ...wide },
  frame: [-330, -300, 660, 480], tall: [-230, -330, 460, 560],
  title: { set: { over: DEC, yaw: 36, pitch: 23 }, room: [0.14, 0.02, 1.04, 0.86], frame: [-265, -200, 450, 330], tall: [-185, -360, 360, 520] },
  beats: [
    { say: "At noon in June, the Sun stands high over this northern garden. One square shaft of its light comes down steeply.", at: "r", set: {}, frame: [-226, -230, 440, 350], tall: [-185, -330, 372, 490] },
    { say: "Ten of its rays land along this one square of lawn.", at: "bl", set: { ...near }, frame: [-84, -52, 128, 70], tall: [-50, -62, 62, 88] },
    { say: "In December the noon Sun is low, and the rays come in at a slant. The same square catches only four.", at: "bl", set: { ...near, over: DEC }, frame: [-84, -52, 128, 70], tall: [-50, -62, 62, 88] },
    { say: "The same light now has two and a half times as much ground to warm.", size: "l", at: "tr", set: { over: DEC }, frame: [-250, -176, 480, 320], tall: [-185, -250, 372, 420] },
    { say: "The slant comes from Earth's lean. In December the north leans away from the Sun, so the light is low, and the garden's day, the bright part of its ring, is short.", at: "br", set: { over: DEC, out: 1, yaw: 26, pitch: 12 }, room: [0, 0, 1, 1], frame: [-825, -944, 1800, 1125], tall: [-560, -900, 960, 1500] },
    { say: "By June the lean is the same, but the Sun is on the other side. The garden faces the light, and its day is long.", at: "bl", set: { over: JUNE, out: 1, yaw: -26, pitch: 12, south: 1 }, room: [0, 0, 1, 1], frame: [-700, -944, 1800, 1125], tall: [20, -900, 760, 1250] },
    { say: "In January both gardens are a little closer to the Sun. The south leans toward it and has its summer. The north leans away, so its light is stretched thin and its days are short.", at: "r", set: { over: DEC, out: 1, yaw: 26, pitch: 4, south: 1 }, room: [0, 0, 1, 1], frame: [-1077, -1004, 2720, 1700], tall: [-820, -1000, 1500, 1900] },
  ],
  play: { say: "Lift the light until the snowman melts. The higher it comes from, the less lawn it has to warm.", at: "bl", set: { over: DEC, out: 0, south: 0, count: 1, ...wide }, frame: [-260, -240, 500, 390], tall: [-185, -360, 372, 520] },
  handles: [{ key: "over", min: DEC, max: JUNE, label: "How high the noon Sun stands over the garden", from: 8, value: (s) => `The noon Sun is ${Math.round(height(s.over))} degrees high, and the shaft covers ${squares(s)} squares of lawn`, at: (s, env) => { const q = scene(s); return view(s, null, q).p(add3(q.N.T([XC, Y0 + Q, 0]), q.sunward, (env?.tall ? 0.62 : 1) * lerp(300, 225, phase(s.over, DEC, JUNE)))); } }],
  draw(g, s, env) {
    const { look, t } = env, q = scene(s), w = view(s, g, q), p = w.p;
    starfield(g, look, { t, n: 170 });
    if (s.out > 0.001) { // Earth comes up from below the page while we draw back
      const c = q.E.at, a = p(add3(c, q.sunward, 4000)), b = p(c), far = Math.hypot(a[0] - b[0], a[1] - b[1]) / 4000;
      sunbeam(g, look, a, b, { half: R * 0.99, alpha: 0.55 * phase(s.out, 0.3, 0.9) * phase(far, 0.2, 0.8), t });
      const E = { ...q.E, axis: phase(s.out, 0.5, 0.95), cities: 0.55, layer: -5 }, ring = { dark: mix(look.sea, look.edge, 0.55), day: look.light, thick: R * 0.02, alpha: phase(s.out, 0.75, 1) };
      earth(w, look, E); latitude(w, look, E, LA, ring);
      const south = env.pos >= 6 ? +(s.south > 0) : env.tall ? clamp((env.pos - 5.86) / 0.1) : +(s.south > 0.5); // the southern garden joins while it is below the page, or on a phone behind the words
      if (south > 0) { latitude(w, look, E, -LA, { ...ring, alpha: ring.alpha * south }); garden(w, look, q.S, { ...s, over: -s.over }, t, south, env); }
    }
    garden(w, look, q.N, s, t, 1, env);
    w.done();
    if (s.count > 0) { g.label(`${squares(s)} squares of lawn`, add(p(q.N.T([XC, -100, -44])), [0, 46 * g.px]), { size: 20, bold: true, alpha: s.count * (1 - phase(s.out, 0, 0.12)) }); }
  },
  notes: {
    answer: "Because Earth leans, and the lean is what makes the seasons. In January the north leans away from the Sun, so its days are short, and the light comes in low and has far more ground to warm. Being about three percent closer than in July does not make up for that. In the south it is summer.",
    meet: [
      ["Your own shadow at noon", "Long shadows mean low light. In summer your noon shadow is short. In winter the low Sun stretches it across the ground."],
      ["Early evening", "It cools down before sunset, partly for the same reason. The rays come in low, and each one covers more ground."],
      ["Tilted solar panels", "Panels are propped up at an angle so the light hits them more squarely, and each one catches more."],
      ["Christmas in Australia", "December is the south's turn to lean toward the Sun, so Christmas there comes in summer."],
    ],
    number: ["2.5", "times as much ground. That is how far the same noon light stretches in December compared with June, halfway between the equator and the North Pole."],
    wrong: ["It is summer when Earth is closest to the Sun.", "Earth is closest in early January, about two weeks after the shortest day in the north. The whole planet is equally close that day, yet the north is cold and the south is warm."],
    about: { name: "Season", wiki: "https://en.wikipedia.org/wiki/Season" }, see: ["astronomy/axial-tilt", "astronomy/day-length", "cartography/latitude-and-longitude"],
  },
};

/** The garden, its weather and the shaft of light that lands on it. */
function garden(w, look, G, s, t, alpha, env) {
  const { T, X, Y, Z, h } = G, g = w.g, p = w.p, px = g.px, sh = Math.sin(h), snow = 1 - phase(s.over, -17, 2), leaf = phase(s.over, -8, 16), P2 = (x, y, z) => p(T([x, y, z])), poly = (pts, o) => g.poly(pts.map((c) => P2(...c)), o);
  const grass = mix(look.land, look.sea, 0.3), soil = mix(look.brass, look.edge, 0.5), lit = lerp(-0.4, -0.02, sh) + 0.1 * snow, faces = (n) => dot3(n, w.eye) > 0, B = 100, L = 200, D = 44;
  const west = dot3(Y, w.eye), sunny = [-Math.cos(h), 0, sh], hx = A / sh, beam = (x, y, d) => T([x + sunny[0] * d, y, sunny[2] * d]);
  const cover = (c) => mix(c, mix(look.cream, look.sea, 0.3), 0.92 * snow);
  w.paint(G.c, () => g.with({ alpha }, () => {
    // the block of ground
    const side = (a, b, n, k) => { if (!faces(n)) return; const c = shade(soil, k), z = (d) => [[...a, -d], [...b, -d]]; poly([[...a, 0], [...b, 0], ...z(D).reverse()], { fill: c, stroke: look.edge, width: 1 }); poly([...z(20), ...z(28).reverse()], { fill: shade(c, -0.16) }); range(n === X ? 0 : 34, (i) => { const u = hash(i, 31), d = lerp(12, 40, hash(i, 32)), q = 0.8 + 1.8 * hash(i, 33) ** 2, m = [lerp(a[0], b[0], lerp(0.01, 0.99, u)), lerp(a[1], b[1], lerp(0.02, 0.98, u))]; g.circle(P2(...m, -d), q, { fill: shade(c, i % 3 ? 0.22 : -0.3) }); }); poly([[...a, 0], [...b, 0], ...z(7).reverse()], { fill: shade(cover(grass), k - 0.12), stroke: look.edge, width: 0.8 }); };
    side([-L, -B], [L, -B], Y.map((v) => -v), -0.08); side([L, B], [-L, B], Y, -0.08); side([-L, -B], [-L, B], X.map((v) => -v), 0.12); side([L, -B], [L, B], X, -0.3);
    if (!faces(Z)) return;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) { const x = -L + i * Q, y = -B + j * Q, c = shade(cover(grass), lit + ((i + j) % 2 ? 0.07 : -0.03)); poly([[x, y, 0], [x + Q, y, 0], [x + Q, y + Q, 0], [x, y + Q, 0]], { fill: c, stroke: c, width: 0.6 }); }
    // shadows of the tree, thrown as far as the Sun's height makes them
    const cot = 1 / Math.tan(h), dark = { stroke: look.edge, thick: 2.2, alpha: 0.42, cap: "round" }, flat = ([x, y, z]) => P2(x + z * cot, y, 0);
    g.with({ clip: [[-L, -B, 0], [L, -B, 0], [L, B, 0], [-L, B, 0]].map((c) => P2(...c)) }, () => {
      g.line(LIMBS.filter((l) => l.i < 4).map((l) => [flat(l.a), flat(l.b)]), dark);
      if (leaf > 0.02) g.poly(CROWN.map(([x, y, z, r]) => range(28, (i) => { const f = (i / 28) * TAU; return P2(x + z * cot + (r * leaf * Math.cos(f)) / sh, y + r * leaf * Math.sin(f), 0); })), { fill: look.edge, alpha: 0.42 });
    });
    // the ground the shaft lands on
    const foot = [[XC - hx, Y0, 0], [XC + hx, Y0, 0], [XC + hx, Y0 + 2 * A, 0], [XC - hx, Y0 + 2 * A, 0]]; poly(foot, { fill: look.light, alpha: 0.42 + 0.24 * sh }); poly(foot, { stroke: look.sun, width: 2, alpha: 0.95 });
    if (s.one > 0) poly([[XC - Q / 2, Y0, 0], [XC + Q / 2, Y0, 0], [XC + Q / 2, Y0 + Q, 0], [XC - Q / 2, Y0 + Q, 0]], { stroke: look.rust, width: 3.4, alpha: s.one });
    // blades of grass, when we are near enough to see them
    const blade = phase(px, 0.24, 0.12); if (blade > 0) for (let k = 0; k < 3; k++) g.line(range(210, (i) => { const x = lerp(-110, 70, hash(i, k)), y = lerp(-B, 20, hash(i, k + 7)), z = 1.2 + 1.5 * hash(i, k + 13); return [P2(x, y, 0), P2(x + 0.7 * (hash(i, k + 20) - 0.5), y, z)]; }), { stroke: shade(cover(grass), [-0.3, 0.05, 0.3][k]), width: 1.2, alpha: blade * 0.7 });
  }), { layer: -2 });
  // the fence along the west side, drawn as one piece: behind everything, or in front of it when we look from the west
  w.paint(T([0, B, 0]), () => g.with({ alpha }, () => { const wood = shade(mix(look.cream, look.brass, 0.25), lit), y = B - 5; for (const z of [8, 18]) poly([[-L + 4, y, z], [L - 4, y, z], [L - 4, y, z + 3], [-L + 4, y, z + 3]], { fill: shade(wood, -0.2), stroke: look.edge, width: 0.7 }); range(27, (i) => { const x = -L + 7 + i * 14.6; poly([[x, y, 0], [x + 6, y, 0], [x + 6, y, 22], [x + 3, y, 27], [x, y, 22]], { fill: wood, stroke: look.edge, width: 0.7 }); }); }), { layer: west > 0 ? 4 : -1 });
  // the tree: always the same limbs, with leaves when the light is strong
  const bark = mix(look.brass, look.edge, 0.4), wood = (k, o) => { for (let i = o.from ?? 0; i < 5; i++) { const l = LIMBS.filter((q) => q.i === i); g.line(l.map((q) => [P2(...q.a), P2(...q.b)]), { cap: "round", ...o, thick: l[0].r * 2 * k + (o.more ?? 0) }); } };
  w.paint(T([...TREE, 40]), () => g.with({ alpha }, () => { wood(1, { stroke: look.edge, more: 2 * px }); wood(1, { stroke: bark }); g.with({ at: [-0.6, -0.3] }, () => { wood(0.35, { stroke: shade(bark, 0.3) }); if (snow > 0) wood(0.4, { stroke: look.cream, alpha: snow * 0.8, from: 1 }); }); }));
  if (leaf > 0.02) CROWN.forEach(([x, y, z, r], i) => w.sphere({ at: T([x, y, z]), r: r * leaf, color: shade(mix(look.land, look.sea, 0.12 + 0.14 * hash(i, 43)), 0.1 * hash(i, 44) - 0.05), gloss: 0.1, alpha }));
  // a snowman, while the cold lasts, and sunflowers after it
  const k = snow, M = [150, -30], at = (x, y, z) => [M[0] + x * k, M[1] + y * k, z * k];
  if (k > 0.05) {
    for (const [z, r] of [[13, 16], [36, 11.5], [53, 8]]) w.sphere({ at: T(at(0, 0, z)), r: r * k, color: shade(look.cream, -0.02), gloss: 0, alpha });
    for (const d of [-1, 1]) w.tube({ points: [at(d * 9, 0, 38), at(d * 20, -2, 45), at(d * 25, -2, 52)].map(T), r: 0.8 * k, color: bark, alpha });
    if (west < 0) w.paint(T(at(0, 0, 53)), () => { for (const x of [-4.4, 0.6]) g.circle(P2(...at(x, -7, 55.5)), 1 * k, { fill: look.edge, alpha }); poly([at(-3, -7, 54), at(-14, -10, 51.5), at(-3, -7, 51.2)], { fill: look.sun, stroke: look.edge, width: 0.7, alpha }); for (const z of [32, 38]) g.circle(P2(...at(-2, -11, z)), 1 * k, { fill: look.edge, alpha }); }, { nudge: -40 });
  }
  if (leaf > 0.05) [[132, -14, 40], [150, -34, 52], [170, -16, 45], [160, 4, 36]].forEach(([x, y, z], i) => { const top = [x - 3, y, z * leaf]; w.tube({ points: [[x, y, 0], [x + 1, y, z * 0.6 * leaf], top].map(T), r: 1.5, width: 0.6, color: mix(look.land, look.sea, 0.3), alpha }); w.paint(T(top), () => { const c = P2(...top), r = 10 * leaf; for (let j = 0; j < 14; j++) { const f = (j / 14) * TAU + i; g.poly([add(c, [Math.cos(f - 0.2) * r * 0.5, Math.sin(f - 0.2) * r * 0.5]), add(c, [Math.cos(f) * r, Math.sin(f) * r]), add(c, [Math.cos(f + 0.2) * r * 0.5, Math.sin(f + 0.2) * r * 0.5])], { fill: mix(look.sun, look.light, 0.35), alpha }); } g.circle(c, r * 0.42, { fill: shade(look.brass, -0.4), stroke: look.edge, width: 0.7, alpha }); }, { nudge: -4 }); });
  // the shaft: two of its sides, engraved with the rays themselves
  w.paint(G.c, () => g.with({ alpha }, () => {
    const far = lerp(900, 3200, s.out), y1 = Y0 + 2 * A, a = p(beam(XC, Y0, 0)), b = p(beam(XC, Y0, far)), fade = (k) => g.linear(a, b, [[0, seen(look.light, k)], [0.5, seen(look.light, k * 0.85)], [1, seen(look.light, 0)]]), n = Math.floor(A / GAP), offs = range(2 * n, (i) => (i - n + 0.5) * GAP), W = Math.max(0.42, 0.9 * px);
    g.poly([beam(XC + hx, Y0, 0), beam(XC + hx, y1, 0), beam(XC + hx, y1, far), beam(XC + hx, Y0, far)].map(p), { fill: fade(0.17) });
    const [yn, yf, kn] = west < 0 ? [Y0, y1, phase(-west, 0, 0.22)] : [y1, Y0, phase(west, 0, 0.22)]; // the side of the shaft that faces us
    g.poly([beam(XC - hx, yn, 0), beam(XC + hx, yn, 0), beam(XC + hx, yn, far), beam(XC - hx, yn, far)].map(p), { fill: fade(0.2), alpha: kn });
    g.line(offs.map((o) => [p(beam(XC + hx, Y0 + A + o, 0)), p(beam(XC + hx, Y0 + A + o, far))]), { stroke: fade(0.4), thick: W * 0.8, cap: "butt" });
    const mine = (o) => Math.abs(o / sh) < Q / 2, rays = (f, o) => { const l = offs.filter(f).map((q) => [p(beam(XC + q / sh, yn, 0)), p(beam(XC + q / sh, yn, far))]); if (l.length) g.line(l, { cap: "butt", alpha: kn, ...o }); };
    rays((o) => !mine(o), { stroke: fade(0.85 - 0.45 * s.one), thick: W }); rays(mine, { stroke: fade(0.85 + 0.15 * s.one), thick: W * (1 + 0.5 * s.one) });
    g.line([[p(beam(XC - hx, yn, 0)), p(beam(XC - hx, yn, far))], [p(beam(XC + hx, yn, 0)), p(beam(XC + hx, yn, far))], [p(beam(XC + hx, yf, 0)), p(beam(XC + hx, yf, far))]], { stroke: fade(1), thick: W * 1.3, cap: "butt" });
    // light on its way down, and where each ray lands
    offs.forEach((o, i) => { const d = (1 - mod(t * 0.32 + hash(i, 3), 1)) * 330, len = 9; g.line([p(beam(XC + o / sh, yn, d)), p(beam(XC + o / sh, yn, d + len))], { stroke: look.cream, thick: W * 1.5, cap: "round", alpha: phase(d, 330, 250) * 0.9 * kn }); if (s.one > 0 && mine(o)) g.circle(p(beam(XC + o / sh, Y0, 0)), 0.95, { fill: look.rust, stroke: look.edge, width: 1, alpha: s.one }); });
  }), { layer: 3 });
}
// the tree grows from one trunk: every limb ends in three thinner ones
const TREE = [-128, 58], LIMBS = [];
(function grow(a, d, len, r, i, n) {
  const b = add3(a, d, len); LIMBS.push({ a, b, r, i }); if (i === 4) return;
  const side = unit3(cross(d, [0.3, 0.9, 0.2])), out = cross(d, side), k = i ? 3 : 4;
  for (let j = 0; j < k; j++) { const f = ((j + 0.7 * hash(n + j, 5)) / k) * TAU, w = 0.5 + 0.35 * hash(n + j, 9); grow(b, unit3([0, 1, 2].map((q) => d[q] + w * (side[q] * Math.cos(f) + out[q] * Math.sin(f)) + (q === 2 ? 0.12 : 0))), len * (0.62 + 0.14 * hash(n + j, 2)), r * 0.56, i + 1, n * 4 + j + 1); }
})([...TREE, 0], [0.04, 0, 1], 38, 4.4, 0, 1);
const CROWN = LIMBS.filter((l) => l.i === 2).map((l, i) => [...add3(l.b, unit3(add3(l.b, [...TREE, 62], -1)), 5), 15 + 4 * hash(i, 41)]);
