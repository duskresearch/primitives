// Objects shared by the Photography drawings. One unit is one millimeter, so a frame of film or a sensor is 36 by 24.
//   1. The place          shot, photo, colorAt, toneAt, lookAt, PLACE     one scene, truly projected. Every photograph in the field is taken here
//   2. Developing it      tones                                           exposure, curve, black and white, negative
//   3. Help with solids   nest, rig, hullOf                               group solids so they sort as one, turn them together
//   4. The camera         camera, lens, dial, CAMERA, SPEEDS              solids: x right, y up, z out of the lens
//   5. The shutter        shutter, gap, curtainAt, GATE                   two curtains of four blades on real arms
//   6. The sensor         sensor, mosaic, wells, FILTER, FACE             the chip, its cells from above, and its cells cut open
//   7. Film and paper     filmPath, strip, roller, tank, print, contact, contactAt
//   8. Light and frames   shaft, rain, frame, thirds, pencil, pencilBox
//   9. The place, solid   lighthouse, walker, crystals                    models of the place, and film seen very close
// Parts that take (w, look, ...) belong in a space() from engine/solid.mjs. Parts that take (g, look, ...) are flat.
// Habits: gold (light) is always light. Silver is the first curtain and red the second. A picture is upside down on the sensor and on the film.
import { P as mid, TAU, add, clamp, dist, gauss, hash, lerp, part, polar, rad, range, smooth, sub, through, unit, wobble } from "../../engine/math.mjs";
import { alpha, lab, mix, shade, unlab } from "../../engine/color.mjs";
import { add3, space, turned, unit3 } from "../../engine/solid.mjs";

const memo = new Map(), keep = (key, make) => { let v = memo.get(key); if (v === undefined) { if (memo.size > 6000) memo.clear(); memo.set(key, (v = make())); } return v; };

// ---- 1. The place: a lighthouse at dusk, a jetty that leads to it, a person in a red coat with a dog, a boat, and mountains far behind.
// Everything stands in meters: x to the right, y up from the water, z away from where the camera first stood.
export const PLACE = { eye: 2.9, light: [16.8, 31.6, 140], base: [16.8, 5, 140], tower: 34.5, person: 21, boat: [-112, 0, 420], deck: 1.3, jetty: (z) => -6.3 + (z - 2) * 0.1757 };

/** Works out a photograph of the place, as a list of flat shapes in millimeters on the film (0,0 is the middle, x right, y down).
 *  view: { f: focal length in mm (50), at: [x, y, z] of the camera in meters ([0, 2.9, 0]), rise: how far the horizon sits below the middle, in mm (4), pan: mm to the right (0),
 *          person: distance along the jetty in meters, or null (21), boat: [x, y, z] or null, dog: true, beam: 0-1, fine: false for a simpler picture when it is drawn small, wide: how far it is worked out from the middle, in mm (84) }
 *  Moving `at` changes the perspective. Changing `f` or `pan` only crops, exactly as in a real camera. Keep the result out of draw() when the view never changes; the last ones are remembered anyway. */
export function shot(look, view = {}) {
  const { f = 50, at = [0, PLACE.eye, 0], rise = 4, pan = 0, person = PLACE.person, boat = PLACE.boat, dog = true, beam = 1, fine = true, wide = 84 } = view;
  return keep(JSON.stringify([look.ground, f, at, rise, pan, person, boat, dog, beam, fine, wide]), () => {
    const L = [], put = (p, c, o = {}) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; if (b[2] < -wide || b[0] > wide || b[3] < -wide || b[1] > wide || Math.max(b[2] - b[0], b[3] - b[1]) < (o.min ?? 0.012)) return; L.push({ p, c, a: 1, b, ...o }); };
    const H = [-pan, rise], to = ([x, y, z]) => { const d = Math.max(0.4, z - at[2]); return [H[0] + (f * (x - at[0])) / d, H[1] - (f * (y - at[1])) / d]; }, far = (az, el) => [H[0] + f * az, H[1] - f * el];
    const night = mix(look.sea, look.ground, 0.55), rose = mix(look.dusk, look.leather, 0.22), glow = mix(look.light, look.paper, 0.25), dark = mix(look.edge, look.sea, 0.2);
    // sky, brightest where the sun has gone down
    const W = wide + 4;
    put([[-W, -W], [W, -W], [W, H[1]], [-W, H[1]]], null, { lin: [[0, H[1]], [0, H[1] - f * 0.95], [[0, glow], [0.05, mix(look.light, rose, 0.25)], [0.15, mix(rose, look.light, 0.22)], [0.3, mix(rose, look.sea, 0.35)], [0.52, mix(look.sea, look.dusk, 0.25)], [1, night]]] });
    const sun = far(-0.2, 0.004); put([[-W, H[1] - f * 0.42], [W, H[1] - f * 0.42], [W, H[1]], [-W, H[1]]], null, { rad: [sun, f * 0.42, [[0, look.paper, 0.75], [0.25, look.light, 0.5], [0.6, look.light, 0.16], [1, look.light, 0]]] });
    if (fine) for (let i = 0; i < 26; i++) { const q = far(-1.5 + hash(i, 3) * 3, 0.34 + hash(i, 4) * 0.8), r = f * (0.0007 + 0.0009 * hash(i, 5)); put([[q[0] - r, q[1]], [q[0], q[1] - r], [q[0] + r, q[1]], [q[0], q[1] + r]], look.paper, { a: 0.8, min: 0 }); }
    const disc = (c, r, n = 28) => range(n, (i) => polar(r, (i / n) * TAU, c));
    const moon = far(0.262, 0.262); put(disc(moon, f * 0.02), null, { rad: [moon, f * 0.02, [[0, look.paper, 0.35], [1, look.paper, 0]]] }); put(disc(moon, f * 0.0046), look.paper); // half a degree across, as it is
    // long evening clouds, lit from below
    for (const [az, el, w, h, k] of [[-0.52, 0.107, 0.36, 0.011, 0.1], [-0.12, 0.158, 0.26, 0.012, 0.35], [0.36, 0.12, 0.34, 0.01, 0.25], [0.2, 0.206, 0.4, 0.013, 0.6], [-0.42, 0.236, 0.34, 0.012, 0.7], [0.75, 0.19, 0.3, 0.013, 0.6], [-0.95, 0.17, 0.3, 0.012, 0.5]]) {
      const top = range(17, (i) => { const u = i / 16; return far(az + (u - 0.5) * w, el + h * Math.sin(Math.PI * u) ** 0.7 * (0.7 + 0.5 * wobble(u * 7, i > -1 ? Math.round(az * 50) : 0))); }), bot = range(17, (i) => { const u = 1 - i / 16; return far(az + (u - 0.5) * w, el - h * 0.42 * Math.sin(Math.PI * u) ** 0.8 * (0.8 + 0.4 * wobble(u * 9, 7))); });
      put([...top, ...bot], null, { lin: [far(az, el + h), far(az, el - h * 0.4), [[0, mix(rose, look.sea, 0.35 + k * 0.4)], [1, mix(look.light, rose, 0.15 + k * 0.6)]]], a: 0.9 });
    }
    // mountains, nine and four and a half kilometers away
    for (const [z, h, seed, c, s] of [[9000, 900, 5, mix(mix(look.dusk, look.sea, 0.3), look.light, 0.3), 1700], [4500, 330, 9, mix(mix(look.dusk, look.sea, 0.55), look.light, 0.08), 1000]]) {
      const n = fine ? 220 : 90, x0 = at[0] + ((-W - H[0]) * z) / f, x1 = at[0] + ((W - H[0]) * z) / f, ridge = (x) => h * (0.52 + 0.34 * wobble(x / s, seed) + 0.2 * wobble(x / s * 2.7, seed + 1) + (fine ? 0.09 * wobble(x / s * 7, seed + 2) : 0));
      const R = range(n + 1, (i) => { const x = lerp(x0, x1, i / n); return to([x, Math.max(6, ridge(x)), z]); }); put([...R, [W, H[1]], [-W, H[1]]], null, { lin: [[0, H[1] - (f * h) / z], [0, H[1]], [[0, c], [1, mix(c, look.light, 0.28)]]] });
    }
    // the sea, and the light lying on it
    put([[-W, H[1]], [W, H[1]], [W, W], [-W, W]], null, { lin: [[0, H[1]], [0, H[1] + f * 0.62], [[0, mix(look.light, look.dusk, 0.42)], [0.07, mix(look.dusk, look.sea, 0.35)], [0.3, mix(look.sea, look.ground, 0.22)], [1, mix(look.sea, look.ground, 0.62)]]] });
    const lens = (x, y, w, h) => [[x - w, y], [x - w * 0.4, y - h], [x + w * 0.5, y - h * 0.8], [x + w, y], [x + w * 0.3, y + h], [x - w * 0.5, y + h * 0.7]];
    const N = fine ? 210 : 54; for (let i = 0; i < N; i++) { const d = 0.004 + 0.62 * ((i + 0.5) / N) ** 2.1, y = H[1] + f * d, near = i % 3 !== 0, x = H[0] + f * (near ? -0.2 + gauss(i, 11) * (0.03 + d * 0.32) : -1.5 + 3 * hash(i, 13)), w = f * (0.006 + d * 0.075) * (0.4 + hash(i, 15)), h = f * (0.0006 + d * 0.006); put(lens(x, y, w, h), near ? look.light : mix(look.sea, look.dusk, 0.35), { a: near ? clamp(0.85 - d * 1.35, 0.1) : 0.4 }); }
    // the boat
    if (boat) { const [bx, by, bz] = boat, q = (pts) => pts.map(([x, y]) => to([bx + x, by + y, bz])); put(q([[-4.4, 1.1], [4.8, 1.3], [3.6, 0], [-3.6, 0]]), dark); put(q([[-0.2, 1.8], [-0.2, 11.4], ...range(6, (i) => { const u = i / 5; return [-0.2 - 4.4 * Math.sin((u * Math.PI) / 2) - 0.5 * Math.sin(u * Math.PI), 11.4 - 9.4 * u]; })]), look.paper); put(q([[0.3, 10.4], [0.3, 1.8], [4.3, 1.7], [2.2, 5.2]]), mix(look.paper, look.dusk, 0.35)); put(q([[-3.6, 0], [3.6, 0], [2.4, -1.4], [-1, -7], [-2.6, -1.4]]), dark, { a: 0.35 }); }
    // the rock, the keeper's house and the tower
    const [lx, ly, lz] = PLACE.base, S = (pts) => pts.map(([x, y]) => to([lx + x, y, lz])), rock = mix(look.edge, look.sea, 0.34), wet = mix(look.edge, look.sea, 0.12);
    const crag = [[-17, 0], [-15.5, 1.6], [-13, 2.2], [-11.5, 3.7], [-8, 4.1], [-6.4, 5.1], [5.4, 5.2], [9, 4.6], [16.5, 4.5], [18, 3.1], [21, 2.6], [22.5, 1.2], [25, 0]];
    put(S([...crag, [24, -0.5], [-16, -0.5]]), rock);
    for (const t of [[[-15.5, 1.6], [-13, 2.2], [-12, 0.8], [-14, 0]], [[-11.5, 3.7], [-8, 4.1], [-7, 1.7], [-10.4, 1.4]], [[-6.4, 5.1], [-1, 5.1], [-3, 2.8], [-5.6, 2.4]], [[1, 5.2], [5.4, 5.2], [3.4, 2.2], [0.4, 3]], [[9, 4.6], [13, 4.55], [11, 2.1], [8, 2.6]]]) put(S(t), mix(rock, look.dusk, 0.3));
    for (const t of [[[-12, 0.8], [-10.4, 1.4], [-8, 0], [-13, 0]], [[-3, 2.8], [0.4, 3], [2, 0], [-4, 0]], [[3.4, 2.2], [8, 2.6], [7, 0], [3, 0]], [[13, 4.5], [18, 3.1], [16, 0], [12, 1]]]) put(S(t), wet);
    put(S([[-16, 0], [24, 0], [20, -1.4], [6, -2.4], [-9, -1.6]]), wet, { a: 0.55 });
    const wall = mix(look.paper, look.dusk, 0.3); put(S([[8.4, 4.6], [16, 4.6], [16, 8.2], [8.4, 8.2]]), null, { lin: [to([lx + 8.4, 0, lz]), to([lx + 16, 0, lz]), [[0, wall], [1, mix(wall, look.sea, 0.5)]]] }); put(S([[7.9, 8.1], [9.6, 10.9], [14.8, 10.9], [16.5, 8.1]]), mix(shade(look.leather, -0.3), look.dusk, 0.42)); put(S([[13.2, 10.6], [14.3, 10.6], [14.3, 12.2], [13.2, 12.2]]), mix(shade(look.leather, -0.5), look.sea, 0.35)); put(S([[10, 5.7], [11.2, 5.7], [11.2, 7.2], [10, 7.2]]), look.light); put(S([[13, 4.6], [14.2, 4.6], [14.2, 7], [13, 7]]), dark);
    // tower: five painted bands between the rock and the gallery, round, so its edges bow upward above your eye
    const up = (y) => (y - at[1]) / Math.max(20, lz - at[2]), rAt = (y) => lerp(3.3, 2.15, ((y - ly) / 22) ** 0.85), band = (y0, y1, r0, r1, c, o) => { const e = (y, r, d) => range(9, (i) => { const u = lerp(-1, 1, i / 8); return [r * u, y + d * r * up(y) * (Math.sqrt(1 - u * u))]; }); put(S([...e(y1, r1, 1), ...e(y0, r0, 1).reverse()]), null, { lin: [to([lx - r0, 0, lz]), to([lx + r0, 0, lz]), [[0, shade(c, -0.06)], [0.2, mix(shade(c, 0.22), look.light, 0.2)], [0.45, c], [0.8, mix(shade(c, -0.36), look.sea, 0.22)], [1, mix(shade(c, -0.24), look.sea, 0.2)]]], ...o }); };
    const cuts = [5, 9.8, 14.4, 18.8, 23, 27]; for (let i = 0; i < 5; i++) band(cuts[i], cuts[i + 1], rAt(cuts[i]), rAt(cuts[i + 1]), i % 2 ? look.leather : look.paper);
    for (const y of [12, 17.6, 22]) put(S([[-0.9, y], [-0.2, y], [-0.2, y + 1.3], [-0.55, y + 1.6], [-0.9, y + 1.3]]), dark); put(S([[-1.5, 5], [0, 5], [0, 7.3], [-0.75, 7.9], [-1.5, 7.3]]), dark);
    band(26.6, 27.7, 2.4, 3.1, mix(look.silver, look.sea, 0.4)); band(29.9, 33.2, 1.55, 1.55, look.light); // the lamp room is lit
    band(27.7, 29.9, 1.75, 1.75, look.paper); for (const u of [-1.55, -0.95, 0, 0.95, 1.4]) put(S([[u, 29.9], [u + 0.15, 29.9], [u + 0.15, 33.2], [u, 33.2]]), dark, { min: 0 }); put(S([[-0.75, 30.3], [0.75, 30.3], [0.75, 32.8], [-0.75, 32.8]]), mix(look.paper, look.light, 0.2));
    if (fine) { for (let i = 0; i <= 10; i++) { const x = -3.05 + i * 0.6; put(S([[x, 27.7], [x + 0.09, 27.7], [x + 0.09, 29.1], [x, 29.1]]), dark, { min: 0 }); } } put(S([[-3.1, 28.95], [3.1, 28.95], [3.1, 29.15], [-3.1, 29.15]]), dark, { min: 0 });
    put(S([[-1.95, 33.1], [1.95, 33.1], ...range(11, (i) => { const a = (i / 10) * Math.PI; return [1.7 * Math.cos(a), 33.3 + 1.6 * Math.sin(a)]; })]), null, { lin: [to([lx - 1.9, 0, lz]), to([lx + 1.9, 0, lz]), [[0, shade(look.leather, 0.1)], [1, shade(look.leather, -0.55)]]] }); put(S([[-0.09, 34.7], [0.09, 34.7], [0.06, 37], [-0.06, 37]]), dark, { min: 0 }); put(S(disc([0, 35.1], 0.36, 10)), shade(look.brass, -0.1), { min: 0 });
    // the lamp's glow and its two long beams
    const lamp = to(PLACE.light), m = f / Math.max(20, lz - at[2]);
    if (beam > 0) { for (const [dx, dy, w, a] of [[-150, 21, 8.5, 0.34], [120, 13, 7, 0.26]]) { const e = [lamp[0] + dx * m, lamp[1] - dy * m]; put([[lamp[0], lamp[1] - 0.7 * m], [e[0], e[1] - w * m], [e[0], e[1] + w * m], [lamp[0], lamp[1] + 0.7 * m]], null, { lin: [lamp, e, [[0, look.light, a * 2 * beam], [0.35, look.light, a * 0.8 * beam], [1, look.light, 0]]] }); } put(disc(lamp, 11 * m), null, { rad: [lamp, 11 * m, [[0, look.paper, 0.95 * beam], [0.14, look.light, 0.62 * beam], [0.45, look.light, 0.2 * beam], [1, look.light, 0]]] }); }
    for (let i = 0; i < (fine ? 15 : 6); i++) { const y = -1.6 - 2.2 * i ** 1.35; put(S(lens(gauss(i, 31) * 0.8, y, 1.4 + 1.5 * hash(i, 32) + i * 0.06, 0.2 + i * 0.035)), look.light, { a: 0.62 * (1 - i / 17) }); }
    // the jetty, seen from its right-hand side
    const J = PLACE.jetty, D = PLACE.deck, z0 = Math.max(4, at[2] + 1.6), z1 = 131, zs = range(46, (i) => 1 / lerp(1 / (z0 - at[2]), 1 / (z1 - at[2]), i / 45) + at[2]), half = 1.15, wood = mix(look.edge, look.dusk, 0.3), edgeOf = (dx, y) => zs.map((z) => to([J(z) + dx, y, z]));
    if (at[2] < z1 - 6) {
      const posts = range(24, (i) => 6 + i * 5.4).filter((z) => z > z0 && z < z1).reverse(), post = (z, dx, y0, y1, c, w = 0.13) => put([to([J(z) + dx - w, y0, z]), to([J(z) + dx + w, y0, z]), to([J(z) + dx + w, y1, z]), to([J(z) + dx - w, y1, z])], c, { min: 0 }), rope = (dx) => { for (let k = 1; k < posts.length; k++) { const a = posts[k], b = posts[k - 1], e = range(7, (i) => { const u = i / 6, z = lerp(a, b, u); return [J(z) + dx, D + 1.0 - 0.75 * u * (1 - u), z]; }), th = 0.035; put([...e.map(to), ...[...e].reverse().map(([x, y, z]) => to([x, y - th * 1.6, z]))], wood, { min: 0 }); } };
      for (const z of posts) post(z, half - 0.3, -0.3, D, wet, 0.17); for (const z of posts) post(z, -half + 0.2, -0.3, D - 0.2, wet, 0.17);
      put([...edgeOf(half, -0.1), ...edgeOf(half - 0.2, -2.2).reverse()], wet, { a: 0.4 });
      put([...edgeOf(-half, D), ...edgeOf(half, D).reverse()], null, { lin: [[0, H[1]], [0, H[1] + f * 0.12], [[0, mix(look.light, look.dusk, 0.4)], [0.25, mix(look.dusk, look.light, 0.3)], [1, mix(look.dusk, look.edge, 0.42)]]] });
      if (fine) for (let z = 5; z < 60; z += z < 24 ? 0.3 : 0.9) if (z > z0) put([to([J(z) - half, D, z]), to([J(z) + half, D, z]), to([J(z + 0.045) + half, D, z + 0.045]), to([J(z + 0.045) - half, D, z + 0.045])], wood, { a: 0.6, min: 0 });
      put([...edgeOf(half, D), ...edgeOf(half, D - 0.26).reverse()], wood); rope(-half + 0.08); for (const z of posts) post(z, -half + 0.08, D, D + 1.08, wood, 0.07);
      const nearer = posts.filter((z) => person == null || z <= person), behind = posts.filter((z) => person != null && z > person); for (const z of behind) post(z, half - 0.06, D, D + 1.08, wood, 0.08);
      if (person != null && person > at[2] + 1) { figure([J(person) - 0.1, D, person]); if (dog) hound([J(person) + 0.72, D, person - 0.1]); }
      rope(half - 0.06); for (const z of nearer) post(z, half - 0.06, D, D + 1.08, wood, 0.08);
    }
    // stones on the near shore, below the frame of a 50 mm lens
    const shore = range(241, (i) => { const x = lerp(-26, 26, i / 240); return to([x + at[0], 1.2 + 0.5 * wobble(x * 0.5, 3) + 0.24 * wobble(x * 1.4, 4) + 0.1 * wobble(x * 4.1, 6) + 0.05 * wobble(x * 11, 8) + 0.04 * Math.max(0, x), 7.5 + at[2]]); }); put([...shore, [W, W], [-W, W]], null, { lin: [[0, H[1] + f * 0.17], [0, H[1] + f * 0.5], [[0, mix(wet, look.dusk, 0.16)], [1, look.edge]]] });
    // gulls
    if (fine) for (const [az, el, k] of [[-0.09, 0.128, 1], [-0.045, 0.142, 0.7], [-0.135, 0.15, 0.6], [0.02, 0.118, 0.55]]) { const s = f * 0.0085 * k, q = far(az, el), w = (sd) => [[0, 0], [sd * 0.5, -0.55], [sd * 1.25, -0.3], [sd * 0.55, -0.38], [0, 0.18]].map(([x, y]) => [q[0] + x * s, q[1] + y * s]); put([...w(-1), ...w(1).reverse()], dark, { min: 0 }); }
    return { f, at, rise, pan, layers: L, wide };

    function figure([x, y, z]) { // in meters: long red coat, dark trousers, a pale cap, seen from behind
      const F = (pts) => pts.map(([a, b]) => to([x + a, y + b, z])), C = look.leather, soft = (pts, n = 5) => F(through(pts, n, true));
      put(F([[-0.17, 0], [-0.02, 0], [-0.02, 0.62], [-0.18, 0.62]]), dark, { min: 0 }); put(F([[0.03, 0], [0.19, 0], [0.18, 0.62], [0.02, 0.62]]), dark, { min: 0 });
      put(soft([[-0.31, 0.42], [-0.02, 0.38], [0.31, 0.42], [0.27, 0.95], [0.29, 1.36], [0.13, 1.5], [-0.13, 1.5], [-0.29, 1.36], [-0.26, 0.95]]), null, { lin: [F([[-0.31, 1]])[0], F([[0.31, 1]])[0], [[0, shade(C, 0.18)], [0.4, C], [1, shade(C, -0.42)]]], min: 0 });
      put(F([[-0.012, 0.42], [0.012, 0.42], [0.01, 0.98], [-0.01, 0.98]]), shade(C, -0.55), { min: 0 }); put(soft([[-0.33, 0.9], [-0.27, 0.88], [-0.2, 1.36], [-0.29, 1.36]], 4), shade(C, -0.12), { min: 0 }); put(soft([[0.33, 0.9], [0.27, 0.88], [0.2, 1.36], [0.29, 1.36]], 4), shade(C, -0.48), { min: 0 });
      put(soft([[-0.1, 1.46], [0.1, 1.46], [0.11, 1.62], [0, 1.72], [-0.11, 1.62]]), mix(look.brass, look.dusk, 0.35), { min: 0 }); put(soft([[-0.125, 1.61], [0.125, 1.61], [0.115, 1.74], [0, 1.8], [-0.115, 1.74]]), look.paper, { min: 0 }); put(soft([[-0.16, 1.44], [0.16, 1.44], [0.13, 1.54], [-0.13, 1.54]]), look.paper, { min: 0 });
    }
    function hound([x, y, z]) { // a small dog with a curled tail, sitting, looking the same way
      const F = (pts) => through(pts, 4, true).map(([a, b]) => to([x + a, y + b, z])), C = mix(look.brass, look.light, 0.25);
      put(F([[-0.16, 0], [0.16, 0], [0.18, 0.2], [0.1, 0.42], [-0.08, 0.42], [-0.17, 0.2]]), C, { min: 0 }); put(F([[-0.1, 0.36], [0.1, 0.36], [0.11, 0.52], [0, 0.57], [-0.11, 0.52]]), shade(C, -0.08), { min: 0 });
      for (const s of [-1, 1]) put([[s * 0.1, 0.5], [s * 0.085, 0.66], [s * 0.02, 0.55]].map(([a, b]) => to([x + a, y + b, z])), shade(C, -0.2), { min: 0 }); put(F([[0.02, 0.1], [0.12, 0.12], [0.13, 0.24], [0.04, 0.27], [-0.02, 0.2]]), mix(C, look.paper, 0.6), { min: 0 });
    }
  });
}
const inside = (p, [x, y]) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
const along3 = (stops, t) => { if (t <= stops[0][0]) return [stops[0][1], stops[0][2] ?? 1]; for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const u = (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0] || 1); return [mix(stops[i - 1][1], stops[i][1], u), lerp(stops[i - 1][2] ?? 1, stops[i][2] ?? 1, u)]; } const e = stops.at(-1); return [e[1], e[2] ?? 1]; };
/** The color of a photograph at one point, in millimeters from its middle. For anything that needs numbers: cells, grain, counts. */
export function colorAt(S, x, y) {
  let c = "#000000";
  for (const l of S.layers) { const b = l.b; if (x < b[0] || x > b[2] || y < b[1] || y > b[3] || !inside(l.p, [x, y])) continue; let q = l.c, a = l.a; if (l.lin) { const [A, B, st] = l.lin, d = sub(B, A), r = along3(st, ((x - A[0]) * d[0] + (y - A[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)); q = r[0]; a *= r[1]; } else if (l.rad) { const r = along3(l.rad[2], dist([x, y], l.rad[0]) / l.rad[1]); q = r[0]; a *= r[1]; } c = a >= 0.999 ? q : mix(c, q, a); }
  return c;
}
/** How much light lands there, 0 (none) to 1 (the lamp itself): real light, not how bright it looks. Doubling the light doubles this. */
export const toneAt = (S, x, y) => lab(colorAt(S, x, y))[0] ** 3;
/** Where a point of the place, in meters, lands on the film. */
export const lookAt = (S, [x, y, z]) => [-S.pan + (S.f * (x - S.at[0])) / (z - S.at[2]), S.rise - (S.f * (y - S.at[1])) / (z - S.at[2])];

// ---- 2. Developing
/** Turns the colors of a picture into other colors. Give the result to photo() as `tone`.
 *  { stops: more light (+1 is twice as much, -1 half), curve: (0-1) => 0-1, a tone curve, gray: 0-1 (1 is a black and white print), negative: 0-1 (1 is film with the light parts dark) } */
export function tones(look, { stops = 0, curve, gray = 0, negative = 0 } = {}) {
  const black = mix(look.edge, look.dusk, 0.08), clear = mix(look.film, look.paper, 0.38), silver = mix(look.edge, look.sea, 0.12), k = 2 ** (stops / 3), done = new Map();
  if (!stops && !curve && !gray && !negative) return (c) => c;
  return (c) => { let v = done.get(c); if (v) return v; let [L, a, b] = lab(c); L *= k; a *= k; b *= k; if (curve) { const n = clamp(curve(clamp(L))); const r = L > 0.02 ? n / L : 1; a *= r; b *= r; L = n; } if (L > 1) { a /= L ** 3; b /= L ** 3; L = 1; } v = unlab([L, a, b]); const t = clamp((L - 0.2) / 0.74); if (gray) v = mix(v, mix(black, look.paper, t), gray); if (negative) v = mix(v, mix(clear, silver, t * 0.94), negative); done.set(c, v); return v; };
}
/** Draws a photograph into a box [x, y, w, h]. crop: which part of it, in mm on the film ([-18, -12, 36, 24], a whole 36 by 24 frame).
 *  tone: from tones(). flip: true for the picture as it lies on the sensor or film, seen from the lens (upside down and mirrored). bleed: true to skip the clipping. */
export function photo(g, look, S, box, o = {}) {
  const { crop = [-18, -12, 36, 24], tone = (c) => c, flip = false, alpha: a = 1, bleed = false } = o, kx = box[2] / crop[2], ky = box[3] / crop[3]; if (a < 0.004) return g;
  const [cx, cy, cw, ch] = crop, small = 0.35 * g.px / Math.abs(kx), st = (s) => s.map(([t, c, q = 1]) => [t, q >= 0.999 ? tone(c) : alpha(tone(c), q)]);
  return g.with({ alpha: a, clip: bleed ? undefined : [[box[0], box[1]], [box[0] + box[2], box[1]], [box[0] + box[2], box[1] + box[3]], [box[0], box[1] + box[3]]] }, () => g.with({ at: [box[0] - cx * kx, flip ? box[1] + (cy + ch) * ky : box[1] - cy * ky], scale: [kx, flip ? -ky : ky] }, () => {
    for (const l of S.layers) { const b = l.b; if (b[2] < cx || b[0] > cx + cw || b[3] < cy || b[1] > cy + ch || (b[2] - b[0] < small && b[3] - b[1] < small)) continue; g.poly(l.p, { fill: l.lin ? g.linear(l.lin[0], l.lin[1], st(l.lin[2])) : l.rad ? g.radial(l.rad[0], l.rad[1], st(l.rad[2])) : tone(l.c), alpha: l.a }); }
  }));
}

// ---- 3. Help with solids
/** Several solids that sort among themselves and count as one in the space around them. fn(inner) gets a space with the same view, whose
 *  0,0,0 is `at` and whose unit is k times as big. Give the solids inside `layer` numbers and they paint in that order. */
export function nest(w, at, fn, { k = 1, layer = 0, nudge = 0 } = {}) {
  return w.paint(at, () => { const O = w.p([0, 0, 0]), X = w.p([1, 0, 0]), Y = w.p([0, 1, 0]), a = X[0] - O[0], b = O[0] - Y[0], n = space(w.g, { yaw: (Math.atan2(b, a) * 180) / Math.PI, pitch: (Math.asin(clamp(w.eye[2], -1, 1)) * 180) / Math.PI, scale: Math.hypot(a, b) * k, at: w.p(at) }); fn(n); n.done(); }, { layer, nudge });
}
/** The same calls as a space, but everything is first turned by `turn` ([["x", 90], ...]). P and D carry a point or a direction over;
 *  sees(n) says whether that side faces the reader; up(n) is 1 or -1 to order parts stacked along n. */
export function rig(w, turn = []) {
  const P = (q) => turned(q, turn), D = P, sees = (n) => { const d = D(n); return d[0] * w.eye[0] + d[1] * w.eye[1] + d[2] * w.eye[2]; }, T = (o) => ({ ...o, at: P(o.at ?? [0, 0, 0]), turn: [...(o.turn ?? []), ...turn] });
  const R = { w, g: w.g, P, D, sees, up: (n) => (sees(n) >= 0 ? 1 : -1), p: (q) => w.p(P(q)), tone: (n, c, s) => w.tone(D(n), c, s) };
  for (const k of ["extrude", "box", "cylinder", "lathe", "cone", "sphere"]) R[k] = (o) => (w[k](T(o)), R);
  R.face = (pts, o = {}) => (w.face(pts.map(P), { ...o, normal: o.normal && D(o.normal) }), R); R.line = (pts, o) => (w.line(Array.isArray(pts[0][0]) ? pts.map((l) => l.map(P)) : pts.map(P), o), R); R.paint = (at, fn, o) => (w.paint(P(at), fn, o), R); R.decal = (a, u, v, fn, o) => (w.decal(P(a), D(u), D(v), fn, o), R);
  /** Page points of a circle that lies across an axis ("z" or "y"). */
  R.ring = ([x, y, z], r, axis = "z", n = 72) => range(n, (i) => { const a = (i / n) * TAU, c = r * Math.cos(a), s = r * Math.sin(a); return R.p(axis === "z" ? [x + c, y + s, z] : [x + c, y, z + s]); });
  return R;
}
const STAND = [["x", 90]];
const roundBox = (x0, x1, y0, y1, r, n = 7) => [[x1 - r, y0 + r, -1], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2]].flatMap(([x, y, q]) => range(n + 1, (i) => polar(r, ((q + i / n) * Math.PI) / 2, [x, y])));

// ---- 4. The camera. Real sizes: a body 136 wide, 79 high and 33 deep, with a 50 mm lens. 0,0,0 is on the lens axis at the front of the body; the film lies at z = -28.
export const CAMERA = { back: -33, film: -28, front: 47, glass: 22.5 };
/** Adds the camera to a space. o: { at, k: size (1), turn: how it lies. Without a turn it lies on its back, lens toward the sky (z). standing: true puts it upright, lens toward the reader (-y).
 *  yaw: degrees it is turned about its upright axis when standing, lens: false leaves the lens off and shows the open mount, see: a photograph from shot() to catch in the glass, open: 0-1 iris, speed: the marked shutter time on its dial (125), press: 0-1 shutter button, wind: 0-1 film lever } */
export function camera(w, look, o = {}) {
  const { at = [0, 0, 0], k = 1, standing = false, yaw = 0, speed = 125, press = 0, wind = 0 } = o, turn = o.turn ?? (standing ? [...STAND, ["z", yaw]] : []);
  return nest(w, at, (n) => {
    const R = rig(n, turn), { g } = n, top = R.up([0, 1, 0]), front = R.up([0, 0, 1]), Y = 10 * top, Z = 100 * front, chrome = look.silver, skin = look.leather, dark = mix(look.edge, look.sea, 0.24), shape = roundBox(-70, 66, 0, 33, 15, 14), wide = roundBox(-70.8, 66.8, -0.8, 33.8, 15.6, 14);
    const A = (y, layer, h, c, s = shape, x = {}) => R.extrude({ shape: s, h, axis: "y", at: [0, y, 0], color: c, smooth: true, layer, ...x });
    // the shell: chrome, leather, chrome
    A(-38, -Y, 6, chrome, wide, { gloss: 0.3 }); A(-32, 0, 59, skin); A(27, Y, 13, chrome, wide, { gloss: 0.3 });
    skinOf(R, look, skin, front, top); satin(R, look, front);
    // the raised middle, with the finder windows
    const hump = [[-31, 1.5], [46, 1.5], [46, 30], [-31, 30]]; R.extrude({ shape: rounded2(hump, 2.5), h: 6.5, axis: "y", at: [0, 40, 0], color: chrome, smooth: true, layer: 2 * Y, gloss: 0.3 });
    const win = (x0, x1, y0, y1, z, c, l) => { const q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => R.p([x, y, z])), e = [[x0 - 1.1, y0 - 1.1], [x1 + 1.1, y0 - 1.1], [x1 + 1.1, y1 + 1.1], [x0 - 1.1, y1 + 1.1]].map(([x, y]) => R.p([x, y, z])); R.paint([x0, y0, z], () => { g.poly(e, { fill: shade(chrome, -0.32), stroke: look.edge, width: 1 }).poly(q, { fill: g.linear(q[3], q[1], c), stroke: look.edge, width: 1 }); g.poly([q[3], mid(q[3], q[2], 0.42), mid(q[0], q[1], 0.14), q[0]], { fill: look.paper, alpha: 0.2 }); }, { layer: l }); };
    if (front > 0) { const c = [[0, mix(look.dusk, look.light, 0.45)], [0.45, shade(look.dusk, -0.35)], [1, shade(look.sea, -0.6)]]; win(27, 42, 31.6, 41.6, 0.9, c, Z - 20); win(2, 14, 33.6, 40, 0.9, [[0, mix(look.paper, look.silver, 0.3)], [1, mix(look.silver, look.dusk, 0.35)]], Z - 20); win(-21, -15, 33.6, 39, 0.9, c, Z - 20); }
    // the shoe on top, and the dials
    for (const s of [-1, 1]) R.box({ at: [6 + s * 9.4, 46.5 + 0.7, -16], size: [1.6, 17, 1.4], turn: STAND.map(([a, d]) => [a, -d]), color: chrome, layer: 3 * Y });
    const knob = (x, z, r, y, h, l, c = chrome, lines = 2) => R.cylinder({ at: [x, y, z], r, h, axis: "y", color: c, lines, n: 60, layer: l * Y, gloss: 0.3, width: 0.9 });
    knob(-47, -17, 10.4, 40, 6.6, 3); R.decal([-47, 46.65, -17], [1, 0, 0], [0, 0, 1], () => dial(g, look, 10.4, speed, true), { layer: 3.2 * Y });
    knob(-61.5, -11, 4.6, 40, 2.2, 3.3, chrome, 0); knob(-61.5, -11, 2.7, 42 - 1.4 * press, 2.6, 3.4, look.brass, 0);
    knob(52.5, -17, 9.6, 40, 8.5, 3); knob(52.5, -17, 5.4, 48.5, 1.6, 3.4, shade(chrome, -0.2), 0); R.extrude({ shape: roundBox(-2, 15, -2, 2, 1.9, 4), h: 1.4, axis: "y", at: [52.5, 50.1, -17], turn: [["y", 24]], color: chrome, layer: 3.6 * Y });
    R.extrude({ shape: through([[-3, -3.6], [6, -3.8], [20, -2.6], [31, -1.6], [33, 0.6], [30, 2.6], [18, 3], [5, 4], [-3, 3.6], [-4.6, 0]], 4, true), h: 1.8, axis: "y", at: [-61.5, 44, -20], turn: [["y", -8 + 80 * wind]], color: chrome, smooth: true, layer: 3.8 * Y, gloss: 0.35 });
    // a lever on the front and the lugs for the strap
    if (front > 0) { R.cylinder({ at: [-43, 6, 0], r: 6.2, h: 2.6, color: chrome, n: 44, layer: Z - 15 }); R.extrude({ shape: rounded2([[-3.2, 0], [-2.5, -24], [2.5, -24], [3.2, 0]], 2), h: 2.2, at: [-43, 6, 1.8], color: chrome, layer: Z - 14, gloss: 0.3 }); R.cylinder({ at: [-43, 6, 4], r: 3.2, h: 0.9, color: shade(chrome, -0.25), n: 30, layer: Z - 13 }); R.cylinder({ at: [44, -18, 0], r: 4.4, h: 2.2, color: chrome, n: 40, layer: Z - 15 }); R.cylinder({ at: [44, -18, 2.2], r: 2.2, h: 1, color: shade(chrome, -0.3), n: 24, layer: Z - 14 }); }
    R.cylinder({ at: [0, 0, -2], r: 33.5, h: 4.4, color: chrome, n: 80, layer: Z - 12, gloss: 0.3 });
    if (o.lens === false) { R.cylinder({ at: [0, 0, 2.4], r: 30, h: 0.4, inner: 21, color: shade(chrome, -0.2), n: 72, layer: Z - 11 }); if (front > 0) R.paint([0, 0, 2.6], () => { const r = R.ring([0, 0, 2.8], 21), c = R.p([0, 0, 2.8]); g.poly(r, { fill: g.radial(c, 21 * Math.hypot(...sub(R.p([1, 0, 2.8]), c)), [[0, shade(look.dusk, -0.75)], [1, look.edge]]), stroke: look.edge, width: 1 }); }, { layer: Z - 10 }); }
    else lensParts(R, look, { ...o, layer: Z });
  }, { k, layer: o.layer ?? 0, nudge: o.nudge });
}
const rounded2 = (pts, r) => { const n = pts.length; return pts.flatMap((p, i) => { const a = unit(sub(pts[(i + n - 1) % n], p)), b = unit(sub(pts[(i + 1) % n], p)); return range(6, (j) => { const t = j / 5, A = add(p, a, r), B = add(p, b, r); return [0, 1].map((q) => (1 - t) ** 2 * A[q] + 2 * t * (1 - t) * p[q] + t * t * B[q]); }); }); };
/** The leather: its round ends in soft steps, and small pebbles that follow them. The film door and its eyepiece are on the back. */
function skinOf(R, look, skin, front, top) {
  const { g } = R, dots = [], half = 0.23, zf = front > 0 ? 0 : -33, at = (s) => { const end = s < -55 ? -1 : s > 51 ? 1 : 0, a = end ? Math.min(1.57, (Math.abs(s - (end < 0 ? -55 : 51))) / 15) : 0; return { x: end ? (end < 0 ? -55 : 51) + end * 15 * Math.sin(a) : s, z: end ? zf - front * 15 + front * 15 * Math.cos(a) : zf, n: [end * Math.sin(a), 0, front * Math.cos(a)] }; };
  const lit = (n) => { const d = R.D(n), l = R.w.light, k = clamp((d[0] * l[0] + d[1] * l[1] + d[2] * l[2] + 0.2) / 1.1); return k > 0.5 ? shade(skin, (k - 0.5) * 0.3) : mix(skin, shade(look.dusk, -0.72), (0.5 - k) * 1.5); };
  R.paint([0, 0, 0], () => {
    for (const e of [-1, 1]) for (let i = 0; i < 16; i++) { const a = at(e < 0 ? -55 - i * 1.48 : 51 + i * 1.48), b = at(e < 0 ? -55 - (i + 1) * 1.48 : 51 + (i + 1) * 1.48); if (R.sees(a.n) < 0) break; const c = lit(a.n); g.poly([[a.x, -32, a.z], [b.x, -32, b.z], [b.x, 27, b.z], [a.x, 27, a.z]].map((q) => R.p(q)), { fill: c, stroke: c, width: 0.8 }); }
    g.poly([[-55, -32], [51, -32], [51, 27], [-55, 27]].map(([x, y]) => R.p([x, y, zf])), { fill: g.linear(R.p([-55, 27, zf]), R.p([51, -32, zf]), [[0, lit([0, 0, front])], [0.45, shade(lit([0, 0, front]), 0.05)], [1, lit([0, 0, front])]]) });
    for (let i = 0; i < 1900; i++) { const q = at(-78 + hash(i, 41) * 152), y = -31.4 + hash(i, 42) * 57.8; if ((front > 0 && Math.hypot(q.x, y) < 33) || R.sees(q.n) < 0.1) continue; const u = [q.n[2], 0, -q.n[0]], p = (du, dy) => R.p([q.x + u[0] * du, y + dy, q.z + u[2] * du]); dots.push([p(-half, 0), p(0, half), p(half, 0), p(0, -half)]); }
    g.poly(dots, { fill: shade(skin, -0.4), alpha: 0.55 });
    const rim = (y) => range(60, (i) => at(-77 + (i / 59) * 150)).filter((q) => R.sees(q.n) > 0).map((q) => R.p([q.x, y, q.z])); g.line([rim(26.9), rim(-31.9)], { stroke: look.edge, width: 1.1 }).line(rim(26.2), { stroke: shade(skin, 0.4), width: 0.7, alpha: 0.6 });
    if (front < 0) { const q = (pts) => pts.map(([x, y]) => R.p([x, y, -33])); g.poly(q(rounded2([[-52, -31.8], [48, -31.8], [48, 26.8], [-52, 26.8]], 3)), { stroke: shade(skin, -0.55), width: 1.2 }); }
  }, { layer: 0.5 });
  if (front < 0) { R.cylinder({ at: [34, 34, -33], r: 5.6, h: 2.4, turn: [["x", 180]], color: look.silver, n: 44, layer: 104 }); R.paint([34, 34, -35.5], () => g.poly(R.ring([34, 34, -35.5], 3.7), { fill: g.linear(R.p([30, 38, -35.5]), R.p([38, 30, -35.5]), [[0, look.dusk], [1, look.edge]]), stroke: look.edge, width: 1 }), { layer: 105 }); }
}
/** A soft sheen on the flat chrome, a screw socket under the camera. */
function satin(R, look, front) {
  const { g } = R, zf = front > 0 ? 0.8 : -33.8, path = range(48, (i) => { const a = i < 20 ? lerp(-1.57, 0, i / 19) : i > 27 ? lerp(0, 1.57, (i - 28) / 19) : 0, e = i < 20 ? -55 : i > 27 ? 51 : lerp(-55, 51, (i - 19) / 9); return { x: e + 15.8 * Math.sin(a), z: zf - front * 15.8 + front * 15.8 * Math.cos(a), n: [Math.sin(a), 0, front * Math.cos(a)] }; }).filter((q) => R.sees(q.n) > 0);
  for (const [y0, y1] of [[27, 40], [-38, -32]]) R.paint([0, y0, zf], () => { if (path.length > 1) g.poly([...path.map((q) => R.p([q.x, y1, q.z])), ...[...path].reverse().map((q) => R.p([q.x, y0, q.z]))], { fill: g.linear(R.p([0, y1, zf]), R.p([0, y0, zf]), [[0, alpha(look.paper, 0.42)], [0.28, alpha(look.paper, 0.04)], [0.6, alpha(look.sea, 0.1)], [1, alpha(look.dusk, 0.26)]]) }); }, { layer: R.up([0, 1, 0]) * (y0 > 0 ? 1 : -1) * 10 + 0.5 });
  if (R.sees([0, -1, 0]) > 0.05) R.paint([0, -38, -16], () => { const c = (r, y = -38.02) => R.ring([0, y, -16.5], r, "y", 48); g.poly(c(7.4), { fill: shade(look.silver, 0.16), stroke: look.edge, width: 1 }).poly(c(4.6), { fill: g.linear(R.p([-4, -38, -16]), R.p([4, -38, -16]), [[0, look.edge], [1, shade(look.silver, -0.45)]]), stroke: look.edge, width: 1 }).poly(c(3.6, -36.6), { stroke: shade(look.silver, -0.3), width: 0.8 }); for (const x of [-52, 50]) { const o = R.ring([x, -38.02, -16.5], 5.2, "y", 36), s2 = [[x - 4.4, -17.2], [x + 4.4, -17.2], [x + 4.4, -15.8], [x - 4.4, -15.8]].map(([a, b]) => R.p([a, -38.02, b])); g.poly(o, { fill: shade(look.silver, 0.1), stroke: look.edge, width: 1 }).poly(s2, { fill: shade(look.silver, -0.55) }); } }, { layer: 11 });
}
export const SPEEDS = [1, 2, 4, 8, 15, 30, 60, 125, 250, 500, 1000];
/** The face of the speed dial, flat, radius r, around 0,0. The numbers are fractions of a second: 125 is 1/125. value sits at the mark (up, or down if flip). */
export function dial(g, look, r, value = 125, flip = false) {
  const i0 = SPEEDS.reduce((b, v, i) => (Math.abs(Math.log(v / value)) < Math.abs(Math.log(SPEEDS[b] / value)) ? i : b), 0), n = SPEEDS.length;
  g.circle([0, 0], r * 0.93, { fill: g.radial([0, 0], r, [[0, shade(look.silver, 0.12)], [1, shade(look.silver, -0.16)]], [-r * 0.4, -r * 0.4]), stroke: shade(look.silver, -0.5), width: 0.7 }).circle([0, 0], r * 0.34, { stroke: shade(look.silver, -0.4), width: 0.8 });
  SPEEDS.forEach((v, i) => { const a = ((i - i0) / n) * TAU - Math.PI / 2 + (flip ? Math.PI : 0); g.type(String(v), polar(r * 0.68, a), r * (v > 999 ? 0.17 : v > 99 ? 0.2 : 0.25), { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: v === SPEEDS[i0] ? shade(look.leather, -0.12) : look.edge, rot: a + Math.PI / 2 + (flip ? Math.PI : 0) }); });
}
/** The lens alone, standing on its mount with the glass up. o: { at, k, turn, see, open: 0-1 iris, focal: 50 (any focal length; longer ones are drawn longer) } */
export function lens(w, look, o = {}) { return nest(w, o.at ?? [0, 0, 0], (n) => lensParts(rig(n, o.turn ?? []), look, { ...o, layer: 100 }), { k: o.k ?? 1, layer: o.layer ?? 0, nudge: o.nudge }); }
function lensParts(R, look, { see, open = 0.75, focal = 50, layer: L }) {
  const { g } = R, dir = Math.sign(L) || 1, chrome = look.silver, dark = mix(look.edge, look.sea, 0.2), grow = Math.max(0, (focal - 50) * 0.62) - Math.max(0, (50 - focal) * 0.35), F = 47 + grow, big = focal > 100 ? 1 + (focal - 100) / 400 : 1;
  const ringOf = (r, z, h, c, l, lines = 0, inner = 0) => R.cylinder({ at: [0, 0, z], r, h, inner, color: c, lines, n: 96, layer: L + dir * l, gloss: 0.32, width: 0.9 });
  ringOf(31, 2.4, 3.2, shade(chrome, -0.1), 1); ringOf(29.4, 5.6, 6.6, chrome, 2, 2); ringOf(28, 12.2, 8 + grow * 0.6, dark, 3);
  const z1 = 20.2 + grow * 0.6; ringOf(30.6 * big, z1, 15 + grow * 0.3, chrome, 4, 3); ringOf(28.6 * big, z1 + 15 + grow * 0.3, F - 4.6 - z1 - 15 - grow * 0.3, dark, 5); ringOf(30 * big, F - 4.6, 4.6, chrome, 6, 0, 26.6 * big);
  if (R.sees([0, 0, 1]) < 0.02) return;
  // numbers on the dark ring: distance, in meters
  R.paint([0, 0, 14], () => { const nums = ["1", "1.2", "1.5", "2", "3", "5", "10", "∞"], z = 16 + grow * 0.3; nums.forEach((t, i) => { const a = rad(-158 + i * 20), n = [Math.cos(a), Math.sin(a), 0]; if (R.sees(n) < 0.16) return; const p = R.p([28 * n[0], 28 * n[1], z]), u = sub(R.p([28 * n[0] - Math.sin(a), 28 * n[1] + Math.cos(a), z]), p), v = sub(R.p([28 * n[0], 28 * n[1], z - 1]), p); g.ctx.save(); g.ctx.transform(u[0], u[1], v[0], v[1], p[0], p[1]); g.type(t, [0, 0], 4.2, { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: look.paper }); g.ctx.restore(); }); }, { layer: L + dir * 3.5 });
  // looking into the glass
  R.paint([0, 0, F], () => {
    const e = R.ring([0, 0, F - 0.2], 26.6 * big, "z", 90), i = R.ring([0, 0, F - 6], CAMERA.glass * big, "z", 90), c = R.p([0, 0, F - 6]), k = Math.hypot(...sub(R.p([1, 0, F]), R.p([0, 0, F]))) || 1, r = CAMERA.glass * big * k, up = sub(R.p([0, 1, 0]), R.p([0, 0, 0]));
    g.poly(e, { fill: look.edge, stroke: look.edge, width: 1 }); g.poly([e, [...i].reverse()], { fill: g.linear(R.p([-26 * big, 26 * big, F]), R.p([26 * big, -26 * big, F]), [[0, mix(dark, look.edge, 0.4)], [0.55, dark], [1, mix(dark, look.silver, 0.34)]]), rule: "evenodd" });
    for (const q of [24.6, 23.4]) g.poly(R.ring([0, 0, F - 3.6], q * big, "z", 90), { stroke: mix(dark, look.silver, 0.24), width: 0.7 });
    g.with({ clip: i }, () => {
      const deep = (z, q, o2) => g.poly(R.ring([0, 0, z], q * big, "z", 72), o2);
      g.poly(i, { fill: g.radial(c, r, [[0, shade(look.sea, -0.72)], [0.62, mix(shade(look.dusk, -0.62), look.sea, 0.35)], [0.9, mix(look.dusk, look.sea, 0.45)], [1, shade(look.dusk, -0.5)]]) });
      deep(F - 10, 20.4, { fill: mix(look.edge, look.dusk, 0.3), stroke: mix(look.dusk, look.sea, 0.4), width: 1.2, alpha: 0.9 }); deep(F - 15, 17, { fill: mix(look.edge, look.sea, 0.24), stroke: mix(look.sea, look.silver, 0.2), width: 1 }); deep(F - 20, 14.4, { fill: mix(look.edge, look.dusk, 0.18), stroke: mix(look.dusk, look.edge, 0.3), width: 1 });
      // ten iris leaves, and the hole they leave
      const zi = F - 23, hole = range(10, (j) => R.p([...polar(12.6 * big * clamp(open, 0.08, 1), (j / 10) * TAU + 0.2), zi])), rim = range(10, (j) => R.p([...polar(13.8 * big, (j / 10) * TAU + 0.62), zi])); deep(zi, 13.8, { fill: mix(look.edge, look.silver, 0.2) }); g.line(hole.map((h, j) => [h, rim[j]]), { stroke: look.edge, width: 0.9 }); g.poly(hole, { fill: g.radial(R.p([0, 0, zi]), 13 * k * big, [[0, shade(look.dusk, -0.55)], [1, look.edge]]), stroke: look.edge, width: 1 });
      // the front of the glass is a curved mirror: it holds a small bright picture of what the camera sees
      const m = (x, y) => add(add(c, sub(R.p([x * big, 0, 0]), R.p([0, 0, 0]))), up, y * big);
      if (see) { const w0 = 29, h0 = 19, q = m(-15.2, 15.4), ux = sub(m(w0 - 15.2, 15.4), q), uy = sub(m(-15.2, 15.4 - h0), q), pane = through([[0.02, 0.2], [0.24, 0.02], [0.72, 0.0], [0.97, 0.14], [1, 0.5], [0.95, 0.9], [0.66, 0.99], [0.3, 0.98], [0.05, 0.84], [0, 0.5]], 6, true); g.ctx.save(); g.ctx.transform(ux[0], ux[1], uy[0], uy[1], q[0], q[1]); const px = g.px; g.px = px / Math.sqrt(Math.abs(ux[0] * uy[1] - ux[1] * uy[0]) || 1); g.with({ clip: pane }, () => g.with({ at: [1, 0], scale: [-1, 1] }, () => photo(g, look, see, [0, 0, 1, 1], { crop: [-19, -13, 38, 25.3], alpha: 0.94 }))); g.poly(pane, { stroke: mix(look.light, look.paper, 0.4), width: 0.8, alpha: 0.5 }); g.ctx.restore(); g.px = px; }
      for (const [x, y, s, col, a] of [[6.8, -11.2, 4.4, look.dusk, 0.6], [12.4, -13.4, 2.5, look.light, 0.5], [1.2, -14.6, 2, look.sea, 0.9]]) { const q = range(28, (j) => { const t = (j / 28) * TAU, sq = (v) => Math.sign(v) * Math.abs(v) ** 0.62; return m(x + s * 1.35 * sq(Math.cos(t)), y + s * 0.62 * sq(Math.sin(t)) - 0.012 * s * (sq(Math.cos(t)) * s) ** 2); }); g.poly(q, { fill: g.linear(m(x - s, y + s), m(x + s, y - s), [[0, alpha(col, a)], [1, alpha(col, a * 0.25)]]), blend: "screen" }); }
      const arcBand = (r0, r1, a0, a1, col, a) => g.poly([...range(31, (j) => m(...polar(r0, lerp(a0, a1, j / 30)))), ...range(31, (j) => m(...polar(lerp(r1, r0, Math.abs(j / 15 - 1) ** 2), lerp(a1, a0, j / 30))))], { fill: col, alpha: a, blend: "screen" });
      arcBand(21.4, 18.8, rad(200), rad(318), look.dusk, 0.85); arcBand(21.8, 20.6, rad(96), rad(188), look.light, 0.5); arcBand(19, 17.9, rad(-28), rad(22), look.sea, 0.9);
    });
    g.poly(i, { stroke: look.edge, width: 1.4 });
  }, { layer: L + dir * 7 });
  R.decal([0, 0, F - 3.4], [1, 0, 0], [0, -1, 0], () => { const t = "PRIMITIVES  1:1.4 / " + focal; [...t].forEach((ch, i) => { const a = rad(-90 + (i - (t.length - 1) / 2) * 7.6); g.type(ch, polar(24.6 * big, a), 2.5, { font: "Libre Franklin, Arial, sans-serif", weight: 600, rot: a + Math.PI / 2, fill: mix(look.paper, look.silver, 0.3) }); }); }, { layer: L + dir * 8 });
}

// ---- 5. The shutter: two curtains of four thin blades. Every blade hangs from two parallel arms, so it stays level while the arms swing.
// The first curtain (silver) uncovers the gate from the top down. The second (red) covers it again from the top down. In a camera held
// upright that is how a modern shutter runs. 0,0,0 is the middle of the gate, y is up, z is toward the lens.
export const GATE = [36, 24];
const SW = 34, HIGH = 8.6, STACK = [17.2, 17.9, 18.6, 19.3], COVER = [-10.65, -3.55, 3.55, 10.65], PIVOT = [-44, -3.3], LINK = 7.5;
// where each blade is riveted to its arms, found from where the blade must be with the curtain shut and folded away
const RIVETS = COVER.map((y, i) => { const a = -y - PIVOT[1], b = -STACK[i] - PIVOT[1], c = Math.cos(rad(SW)), s = Math.sin(rad(SW)); return [(a - b) / (2 * s), (a + b) / (2 * c)]; });
const bladeAt = (i, t) => { const a = rad(lerp(SW, -SW, t)), [x, y] = RIVETS[i], c = Math.cos(a), s = Math.sin(a); return [PIVOT[0] + x * c - y * s, PIVOT[1] + x * s + y * c]; };
/** What is open: [top, bottom] in mm above the middle of the gate, for a first and second curtain that have run 0-1 of their way. top <= bottom means nothing is. */
export const gap = (first, second) => [Math.min(12, secondEdge(second)), Math.max(-12, bladeAt(0, first)[1] + HIGH / 2)];
const secondEdge = (t) => -bladeAt(0, 1 - t)[1] - HIGH / 2;
/** How far (0-1) a curtain must have run for its edge to stand at y (12 to -12) in the gate. */
export const curtainAt = (y, which = "first") => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2, e = which === "first" ? bladeAt(0, m)[1] + HIGH / 2 : secondEdge(m); if (e > y) a = m; else b = m; } return (a + b) / 2; };
/** Adds the shutter. o: { at, k, turn, standing, first: 0-1, second: 0-1 (0 waiting, 1 run down), plate: 0-1 how solid its back plate is, arms: true, firstColor, secondColor } */
export function shutter(w, look, o = {}) {
  const { at = [0, 0, 0], k = 1, first = 0, second = 0, plate = 1, arms = true, firstColor = look.silver, secondColor = look.leather } = o, turn = o.turn ?? (o.standing ? STAND : []);
  return nest(w, at, (n) => {
    const R = rig(n, turn), d = R.up([0, 0, 1]), { g } = n, steel = mix(mix(look.sea, look.dusk, 0.3), look.edge, 0.4), out = rounded2([[-57, -29], [57, -29], [57, 29], [-57, 29]], 5), hole = [[-18.4, -12.4], [18.4, -12.4], [18.4, 12.4], [-18.4, 12.4]];
    if (plate > 0) {
      R.extrude({ shape: out, holes: [hole], h: 2.4, at: [0, 0, -2.4], color: steel, layer: 0, alpha: plate < 1 ? plate : undefined });
      R.paint([0, 0, 0], () => g.with({ alpha: plate }, () => { const e = (x0, x1, y0, y1) => rounded2([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 2).map(([x, y]) => R.p([x, y, 0.02])); const q = hole.map(([x, y]) => R.p([x, y, 0.03])); g.poly([e(-29, 29, -27, 27), q], { fill: shade(steel, -0.3), stroke: look.edge, width: 0.9, rule: "evenodd" }); g.poly(q, { stroke: shade(look.silver, 0.1), width: 1.4 }); }), { layer: 0.1 * d });
      for (const [x, y] of [[-52.5, 24.5], [52.5, 24.5], [-52.5, -24.5], [52.5, -24.5], [-34, 25], [34, -25]]) { R.cylinder({ at: [x, y, 0], r: 2.3, h: 0.8, n: 28, color: look.brass, layer: 0.5 * d, width: 0.8 }); R.line([[x - 1.5, y - 0.7, 0.85], [x + 1.5, y + 0.7, 0.85]], { stroke: look.edge, width: 1.3, layer: 0.6 * d }); }
    }
    for (const [t, c, m, z0] of [[first, firstColor, 1, 0.5], [1 - second, secondColor, -1, 2.6]]) {
      // m = -1 turns the same curtain half a turn, so it waits above the gate and its arms sit on the right
      const base = z0 < 1 ? 1 : 10, put = (x, y) => [x * m, y * m], pts = [0, 1, 2, 3].map((i) => bladeAt(i, t)), thin = 0.32;
      for (let i = 3; i >= 0; i--) { const [x, y] = pts[i], x0 = x - LINK - 2.6, x1 = 27 + (x + 26) * 0.35, h = HIGH / 2, sh = rounded2([put(x0, y - h), put(x1, y - h), put(x1, y + h), put(x0, y + h)], 1.4), z = z0 + (3 - i) * 0.42, tint = shade(c, -0.05 * i); R.extrude({ shape: sh, h: thin, at: [0, 0, z], color: tint, layer: (base + (3 - i)) * d, gloss: 0.25, width: 1 });
        R.paint([0, 0, z], () => { if (d < 0) return; const q = (yy) => [put(x0 + 1.6, yy), put(x1 - 1.6, yy)].map(([a, b]) => R.p([a, b, z + thin + 0.02])); g.line(q(y + h - 0.8), { stroke: shade(c, 0.45), width: i ? 0.8 : 1.6, alpha: 0.75 }); if (!i) g.line(q(y + h - 2), { stroke: shade(c, -0.4), width: 0.8, alpha: 0.7 }); }, { layer: (base + (3 - i) + 0.4) * d }); }
      if (!arms) continue;
      for (const s of [0, 1]) { const o2 = [-LINK * s, 0], P0 = add(PIVOT, o2), ps = pts.map((q) => add(q, o2)), body = arm(P0, ps).map(([x, y]) => put(x, y)), z = z0 + 2.1 + s * 0.5; R.extrude({ shape: body, h: 0.7, at: [0, 0, z], color: s ? shade(look.silver, -0.2) : look.silver, smooth: true, layer: (base + 5 + s) * d, gloss: 0.3, width: 1 });
        for (const q of ps) R.cylinder({ at: [...put(...q), z + 0.7], r: 0.85, h: 0.4, n: 18, color: look.brass, layer: (base + 5.4 + s) * d, width: 0.7 }); R.cylinder({ at: [...put(...P0), z + 0.7], r: 2.3, h: 1.4, n: 32, color: look.brass, layer: (base + 5.5 + s) * d, width: 0.9 }); R.cylinder({ at: [...put(...P0), z + 2.1], r: 1, h: 0.5, n: 20, color: shade(look.brass, -0.3), layer: (base + 5.6 + s) * d, width: 0.7 }); }
    }
  }, { k, layer: o.layer ?? 0, nudge: o.nudge });
}
/** One arm: a flat bar from its pivot past all four rivets. */
const arm = (p, q) => hullOf([...range(14, (i) => polar(3, (i / 14) * TAU, p)), ...q.flatMap((c) => range(10, (i) => polar(1.75, (i / 10) * TAU, c)))]);
/** The outline around a set of points, like a rubber band. */
export function hullOf(points) { const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && c(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(p), ...half([...p].reverse())]; }

// ---- 6. The sensor: a chip in its frame, 36 by 24, seen from the lens. 0,0,0 is the middle of its surface.
/** o: { at, k, turn, standing, picture(g): paints what lies on it, in mm around 0,0 with y down (use photo with flip: true), sheen: 0-1 the bare silicon's own shine } */
export const FACE = 0.42; // the picture lies this far above the sensor's `at`: put anything that must line up with it (mosaic, wells) at that height
export function sensor(w, look, o = {}) {
  const { at = [0, 0, 0], k = 1, picture, sheen = 1 } = o;
  return nest(w, at, (n) => {
    const R = rig(n, o.turn ?? (o.standing ? STAND : [])), d = R.up([0, 0, 1]), { g } = n, board = mix(mix(look.dusk, look.sea, 0.45), look.edge, 0.52), pot = mix(look.edge, look.silver, 0.2);
    R.extrude({ shape: rounded2([[-30, -22], [30, -22], [30, 22], [-30, 22]], 3), h: 1.6, at: [0, 0, -4.6], color: board, layer: 0 }); R.extrude({ shape: rounded2([[-23.5, -17], [23.5, -17], [23.5, 17], [-23.5, 17]], 1.2), h: 3.4, at: [0, 0, -3], color: pot, layer: d }); if (d < 0) return;
    for (const [x, y] of [[-26.7, 18.7], [26.7, 18.7], [-26.7, -18.7], [26.7, -18.7]]) { R.cylinder({ at: [x, y, -3], r: 2, h: 0.7, n: 26, color: look.brass, layer: 0.6, width: 0.8 }); R.line([[x - 1.2, y - 0.6, -2.25], [x + 1.2, y + 0.6, -2.25]], { stroke: look.edge, width: 1.2, layer: 0.7 }); }
    R.decal([0, 0, FACE], [1, 0, 0], [0, -1, 0], () => {
      g.rect(-20.4, -14.4, 40.8, 28.8, { fill: shade(pot, -0.4), stroke: look.edge, width: 1 });
      const pins = []; for (let x = -17.5; x <= 17.6; x += 1.25) for (const s of [-1, 1]) pins.push([[x, s * 12.1], [x, s * 13.7]]); for (let y = -11.2; y <= 11.3; y += 1.25) for (const s of [-1, 1]) pins.push([[s * 18.1, y], [s * 19.7, y]]);
      g.line(pins, { stroke: look.brass, thick: 0.34, cap: "butt" }).line(pins.map(([a, b]) => [b, b]), { stroke: shade(look.brass, 0.35), thick: 0.62, cap: "round" });
      g.rect(-18, -12, 36, 24, { fill: g.linear([-18, -12], [18, 12], [[0, mix(look.sea, look.dusk, 0.2)], [0.35, mix(look.sea, look.edge, 0.45)], [0.6, mix(look.dusk, look.edge, 0.5)], [1, mix(look.sea, look.edge, 0.55)]]) });
      if (picture) picture(g); if (sheen) g.poly([[-18, -12], [-6, -12], [-15, 12], [-18, 12]], { fill: look.paper, alpha: 0.06 * sheen }).poly([[-3, -12], [1, -12], [-8, 12], [-12, 12]], { fill: look.paper, alpha: 0.05 * sheen }); g.rect(-18, -12, 36, 24, { stroke: look.edge, width: 1.2 });
    }, { layer: 2 });
  }, { k, layer: o.layer ?? 0, nudge: o.nudge });
}
const samples = new WeakMap();
/** The picture as a sensor has it: square cells of one color each, `size` mm across. region [x0, y0, x1, y1] in mm on the film, cell (0, 0) starts at 0,0.
 *  Paints around the middle of the frame, like photo with bleed. o: { tone, flip, alpha, gap: 0-1 dark line between cells, each(color, i, j): change a cell's color } */
export function mosaic(g, look, S, size, [x0, y0, x1, y1], { tone = (c) => c, flip = false, alpha: a = 1, gap: open = 0, each } = {}) {
  if (a < 0.004) return g;
  let m = samples.get(S); if (!m) samples.set(S, (m = new Map())); const e = size * open * 0.5, over = open ? 0 : 0.3 * g.px;
  return g.with({ alpha: a }, () => { for (let j = Math.floor(y0 / size); j * size < y1; j++) for (let i = Math.floor(x0 / size); i * size < x1; i++) { const key = size + ":" + i + ":" + j; let c = m.get(key); if (!c) m.set(key, (c = colorAt(S, (i + 0.5) * size, (j + 0.5) * size))); c = tone(c); if (each) c = each(c, i, j); g.rect(i * size + e, (flip ? -(j + 1) * size : j * size) + e, size - 2 * e + over, size - 2 * e + over, { fill: c }); } });
}
/** The filters over the cells: red, green, blue, and which cell gets which (two greens to every red and blue). */
export const FILTER = { R: "#d8574a", G: "#6aa572", B: "#5a7ccf", at: (c, r) => ((r % 2 + 2) % 2 ? ((c % 2 + 2) % 2 ? "B" : "G") : (c % 2 + 2) % 2 ? "G" : "R") };
/** A block of cells cut open along its front, so you look into the first row. One cell is `cell` mm wide. at: the front left corner of its top.
 *  o: { cell, cols, rows, level(c, r): 0-1 how full, color(c, r): "R" | "G" | "B" | null, lens: 0-1, lift: 0-1 raises lenses and filters off, deep: depth in cells (2.7), beads: how many fill a well (70), top(c, r): paint for the cell's lid, glow } */
export function wells(w, look, o = {}) {
  const { at = [0, 0, 0], cell = 10, cols = 8, rows = 5, level = () => 0.5, color = () => null, lens: cap = 1, lift = 0, deep = 2.7, beads: full = 70, glow = 1 } = o, chip = mix(mix(look.sea, look.dusk, 0.22), look.edge, 0.34);
  return nest(w, at, (n) => {
    const { g } = n, p = n.p, sees = n.eye[2], up = lift * 0.75, v = g.env.view, off = (q) => q.every((a) => a[0] < v[0]) || q.every((a) => a[0] > v[2]) || q.every((a) => a[1] < v[1]) || q.every((a) => a[1] > v[3]);
    n.paint([0, 0, 0], () => {
      const F = (pts) => pts.map(([x, z]) => p([x, 0, z])), top = [[0, 0, 0], [cols, 0, 0], [cols, rows, 0], [0, rows, 0]].map(p);
      if (n.eye[0] > 0.02 || n.eye[0] < -0.02) { const x = n.eye[0] > 0 ? cols : 0; g.poly([[x, 0, 0], [x, rows, 0], [x, rows, -deep], [x, 0, -deep]].map(p), { fill: shade(chip, -0.35), stroke: look.edge, width: 1.2 }); }
      g.poly(F([[0, 0], [cols, 0], [cols, -deep], [0, -deep]]), { fill: g.linear(p([0, 0, 0]), p([0, 0, -deep]), [[0, shade(chip, 0.06)], [1, shade(chip, -0.22)]]), stroke: look.edge, width: 1.2 }); g.poly(top, { fill: shade(chip, 0.12), stroke: look.edge, width: 1.2 });
      // the wells of the front row
      const W = 0.36, R = 0.068, d = deep - 0.62, across = 5, X = sub(p([1, 0, 0]), p([0, 0, 0])), Z = sub(p([0, 0, 1]), p([0, 0, 0])), k = Math.hypot(...X);
      for (let c = 0; c < cols; c++) {
        const m = c + 0.5, cup = [[m - W, 0], ...range(13, (i) => { const a = Math.PI + (i / 12) * Math.PI; return [m + W * Math.cos(a) * Math.min(1, 1), -d + 0.2 + 0.24 * Math.sin(a)]; }), [m + W, 0]], q = F(cup); if (off(q)) continue;
        const L = clamp(level(c, 0)), num = L * full, r = R * k; g.poly(q, { fill: g.linear(p([m, 0, 0]), p([m, 0, -d]), [[0, mix(chip, look.edge, 0.72)], [1, look.edge]]), stroke: mix(chip, look.silver, 0.5), width: 1.3 });
        g.with({ clip: q }, () => {
          const h = (Math.min(num, full * 1.05) / across) * 0.118 + 0.05; if (glow && num > 0.5) g.poly(F([[m - W, -d - 0.05], [m + W, -d - 0.05], [m + W, -d + h + 0.5], [m - W, -d + h + 0.5]]), { fill: g.linear(p([m, 0, -d + h + 0.5]), p([m, 0, -d]), [[0, alpha(look.light, 0)], [0.5, alpha(look.light, 0.24 * glow)], [1, alpha(look.light, 0.34 * glow)]]) });
          for (let i = 0; i < num; i++) { const row = Math.floor(i / across), odd = row % 2, grow = clamp(num - i), z = -d + 0.045 + (row + 0.5) * 0.118 + (1 - grow) * 0.5, x = m + ((i % across) - (across - 1) / 2) * 0.139 + (odd ? 0.03 : -0.03) + (hash(i + c * 97, 5) - 0.5) * 0.012, lowx = row === 0 ? 0.88 : 1, q0 = add(add(p([0, 0, 0]), X, m + (x - m) * lowx), Z, z); g.circle(q0, r, { fill: mix(look.light, look.leather, 0.16 + 0.3 * hash(i + c * 31, 6)), stroke: mix(look.light, look.edge, 0.62), width: 0.7, alpha: grow }).circle([q0[0] - r * 0.28, q0[1] - r * 0.3], r * 0.34, { fill: look.paper, alpha: 0.85 * grow }); }
        });
      }
    }, { layer: 0 });
    // lids, back row first: a colored filter and a round lens on every cell
    n.paint([0, 0, 0.2], () => {
      const X = sub(p([1, 0, 0]), p([0, 0, 0])), Y = sub(p([0, 1, 0]), p([0, 0, 0])), Z = sub(p([0, 0, 1]), p([0, 0, 0])), O = p([0, 0, 0]), at3 = (x, y, z) => [O[0] + X[0] * x + Y[0] * y + Z[0] * z, O[1] + X[1] * x + Y[1] * y + Z[1] * z], ring24 = range(24, (i) => [Math.cos((i / 24) * TAU), Math.sin((i / 24) * TAU)]);
      for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) {
        const f = color(c, r), base = f ? FILTER[f] ?? f : o.top ? o.top(c, r) : mix(look.silver, look.sea, 0.5), t = 0.14, z = up, quad = [at3(c, r, z + t), at3(c + 1, r, z + t), at3(c + 1, r + 1, z + t), at3(c, r + 1, z + t)]; if (off([...quad, at3(c, r, z - 0.2), at3(c, r + 1, z + 1.2 + up)])) continue;
        if (r === 0 || lift > 0.02) g.poly([at3(c, r, z), at3(c + 1, r, z), at3(c + 1, r, z + t), at3(c, r, z + t)], { fill: shade(base, -0.34), stroke: look.edge, width: 0.9 });
        if (sees > 0.02) g.poly(quad, { fill: base, stroke: look.edge, width: 0.9 });
        if (cap > 0.01) { const z2 = z + t + up * 0.9, h = 0.34, ct = at3(c + 0.5, r + 0.5, z2), out = ring24.map(([a, b]) => at3(c + 0.5 + 0.45 * a, r + 0.5 + 0.45 * b, z2 + h * Math.max(0, b) * 0.9)), rr = 0.5 * Math.hypot(...X), hot = at3(c + 0.36, r + 0.56, z2 + h * 0.8);
          g.with({ alpha: cap }, () => { g.poly(out, { fill: g.radial(ct, rr * 1.15, [[0, mix(base, look.paper, 0.72)], [0.4, mix(base, look.paper, 0.34)], [0.85, shade(base, -0.12)], [1, shade(base, -0.3)]], hot), stroke: look.edge, width: 0.9 }); g.ellipse(hot, rr * 0.15, rr * 0.15 * Math.max(0.35, sees), { fill: look.paper, alpha: 0.85 }); }); }
      }
    }, { layer: 1 });
  }, { k: cell, layer: o.layer ?? 0, nudge: o.nudge });
}

// ---- 7. Film and paper
/** The way a strip of film runs. corners: [[x, z], ...] in the plane y = 0; r: how tightly it turns there (a number, or one for each inner corner);
 *  twist: [[from, to], ...] stretches, in mm along the film, over which it turns over once. Gives { length, at(s): { p, t, b, straight } }. */
export function filmPath(corners, { r = 9, twist = [] } = {}) {
  const pts = [], C = corners;
  C.forEach((p, i) => { if (!i || i === C.length - 1) return pts.push(p); const u = unit(sub(C[i - 1], p)), v = unit(sub(C[i + 1], p)), half = Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1)) / 2, q = Array.isArray(r) ? r[i - 1] : r, back = q / Math.tan(half), a = add(p, u, back), b = add(p, v, back), c = add(p, unit(add(u, v)), q / Math.sin(half)), a0 = Math.atan2(a[1] - c[1], a[0] - c[0]); let da = Math.atan2(b[1] - c[1], b[0] - c[0]) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const n = Math.max(4, Math.ceil(Math.abs(da) * q / 1.6)); for (let k = 0; k <= n; k++) pts.push(polar(q, a0 + (da * k) / n, c)); });
  const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + dist(pts[i - 1], pts[i])); const total = S.at(-1);
  const spinAt = (s) => twist.reduce((a, [f, e]) => a + Math.PI * smooth((s - f) / (e - f)), 0);
  const at = (s) => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const u = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), a = pts[i - 1], b = pts[i], t2 = unit(sub(b, a)), t = [t2[0], 0, t2[1]], nrm = [-t2[1], 0, t2[0]], w = spinAt(s), c = Math.cos(w), q = Math.sin(w); return { p: [lerp(a[0], b[0], u), 0, lerp(a[1], b[1], u)], t, b: [nrm[0] * q, c, nrm[2] * q] }; };
  const stops = [...S]; for (const [f, e] of twist) for (let k = 0; k <= 76; k++) stops.push(lerp(f, e, k / 76)); stops.sort((a, b) => a - b);
  return { length: total, at, stops };
}
/** A strip of 35 mm film along a path from filmPath(). o: { s0, s1: the stretch to draw, layer, edge: 0-1 how developed the borders are,
 *  alpha, frames: [{ s: middle of the frame along the path, shot, dev: 0-1 how far its picture has come out, crop, label, draw(g): paint your own instead, in mm around 0,0 }] }. The pictures lie as the lens throws them, upside down. */
export function strip(w, look, path, o = {}) {
  const { s0 = 0, s1 = path.length, frames = [], edge: done = 0 } = o, { g } = w, cuts = [s0, ...path.stops.filter((s) => s > s0 + 0.01 && s < s1 - 0.01), s1], M = path.at((s0 + s1) / 2).p, neg = tones(look, { negative: 1 });
  if (o.alpha != null && o.alpha < 0.004) return w;
  return w.paint(M, () => g.with({ alpha: o.alpha ?? 1 }, () => {
    const P = (q, y) => w.p([q.p[0] + q.b[0] * y, q.p[1] + q.b[1] * y, q.p[2] + q.b[2] * y]), v = g.env.view, raw = look.film, clear = mix(look.film, look.paper, 0.38), base = mix(raw, clear, done), parts = [], sans = (dev) => ({ font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: look.edge, alpha: dev * 0.8 });
    for (let i = 1; i < cuts.length; i++) {
      const sa = cuts[i - 1], sb = cuts[i]; if (sb - sa < 1e-4) continue; const A = path.at(sa + 1e-4), B = path.at(sb - 1e-4), Q = [P(A, 17.5), P(B, 17.5), P(B, -17.5), P(A, -17.5)];
      if (Q.every((a) => a[0] < v[0]) || Q.every((a) => a[0] > v[2]) || Q.every((a) => a[1] < v[1]) || Q.every((a) => a[1] > v[3])) continue;
      const nn = unit3([A.t[1] * A.b[2] - A.t[2] * A.b[1], A.t[2] * A.b[0] - A.t[0] * A.b[2], A.t[0] * A.b[1] - A.t[1] * A.b[0]]), f = nn[0] * w.eye[0] + nn[1] * w.eye[1] + nn[2] * w.eye[2] > 0 ? 1 : -1, l = w.light, k = f * (nn[0] * l[0] + nn[1] * l[1] + nn[2] * l[2]), c = shade(base, clamp((k - 0.62) * 0.75, -0.42, 0.2));
      g.poly(Q, { fill: c, stroke: c, width: 0.7 }); g.line([[Q[0], Q[1]], [Q[3], Q[2]]], { stroke: look.edge, width: 1.1, cap: "butt" });
      // flat on this piece: x along the film, y toward its lower edge
      const O = w.p(A.p), O2 = w.p(B.p), X = [(O2[0] - O[0]) / (sb - sa), (O2[1] - O[1]) / (sb - sa)], mb = unit3(add3(A.b, B.b)), Yv = sub(P({ p: A.p, b: mb }, -1), O), area = Math.abs(X[0] * Yv[1] - X[1] * Yv[0]); if (area < 0.004) continue;
      parts.push({ sa, sb, area, m: [X[0], X[1], Yv[0], Yv[1], O[0] - X[0] * sa, O[1] - X[1] * sa] });
    }
    // the base first, then the pictures, then the holes and the lettering, so that no seam shows where the film bends
    const on = (q, fn) => { const px = g.px; g.ctx.save(); g.ctx.transform(...q.m); g.px = px / Math.sqrt(q.area); fn(); g.ctx.restore(); g.px = px; };
    const cut = (q, F, e, fn) => (F.s - 18 >= q.sa && F.s + 18 <= q.sb ? fn() : g.with({ clip: [[q.sa - e, -17.5], [q.sb + e, -17.5], [q.sb + e, 17.5], [q.sa - e, 17.5]] }, fn)), here = (q) => frames.filter((F) => F.s + 18 >= q.sa && F.s - 18 <= q.sb);
    for (const q of parts) { const list = here(q); if (list.length) on(q, () => { for (const F of list) cut(q, F, 0.3, () => { const box = [F.s - 18, -12, 36, 24], dev = F.dev ?? 1; if (F.draw) g.with({ at: [F.s, 0] }, () => F.draw(g)); else if (dev > 0.01) photo(g, look, F.shot, box, { crop: F.crop, flip: true, tone: neg, alpha: dev }); g.rect(...box, { stroke: look.edge, width: 0.7, alpha: 0.12 + 0.5 * dev }); }); }); }
    for (const q of parts) on(q, () => {
      const holes = []; for (let n = Math.floor(q.sa / 4.75); n * 4.75 < q.sb + 2; n++) { const m = n * 4.75 + 2.4; if (m < q.sa || m >= q.sb) continue; for (const y of [-14, 14]) holes.push(rounded2([[m - 0.99, y - 1.4], [m + 0.99, y - 1.4], [m + 0.99, y + 1.4], [m - 0.99, y + 1.4]], 0.45)); }
      if (holes.length) g.poly(holes, { fill: look.ground, stroke: look.edge, width: 0.8 });
      for (const F of here(q)) { const dev = F.dev ?? 1; if (F.label && dev > 0.2) cut(q, F, 0, () => g.type(F.label, [F.s - 12, 16.35], 1.7, sans(dev)).type("PRIMITIVES 400", [F.s + 7, 16.35], 1.5, { ...sans(dev), track: 0.2 })); }
    });
  }), { layer: o.layer ?? 0, nudge: o.nudge });
}
/** A chrome roller lying across the film. at: [x, z] of its middle. */
export function roller(w, look, { at: [x, z], r = 7, wide = 46, layer = 0, y = 0 }) { return nest(w, [x, y, z], (n) => { n.cylinder({ at: [0, wide / 2 + 3, 0], r: r * 0.34, h: 5, axis: "y", turn: [["x", 0]], color: look.brass, n: 28, layer: 0 }); n.cylinder({ at: [0, -wide / 2, 0], r, h: wide, axis: "y", color: look.silver, n: 56, layer: 1, gloss: 0.4 }); n.cylinder({ at: [0, -wide / 2 - 4, 0], r: r * 0.34, h: 4, axis: "y", color: look.brass, n: 28, layer: 2 }); }, { layer }); }
/** A glass tank of developer. size: [length, width, depth] in mm, at: the middle of its rim. Paint part: "back" before the film and part: "front" after it. full: how high the liquid stands, 0-1 */
export function tank(w, look, { at = [0, 0, 0], size = [150, 60, 46], part: side, full = 0.84, layer = 0, tint = mix(look.sea, look.dusk, 0.3) } = {}) {
  const [L, W, D] = size, { g } = w, q = (...pts) => pts.map(([x, y, z]) => w.p([at[0] + (x * L) / 2, at[1] + (y * W) / 2, at[2] + z * D])), h = full - 1, glassy = mix(look.sea, look.silver, 0.5), line = { stroke: mix(glassy, look.paper, 0.35), width: 1.2 };
  return w.paint(at, () => {
    if (side === "back") { g.poly(q([-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]), { fill: shade(tint, -0.5), ...line, alpha: 0.95 }); g.poly(q([-1, 1, 0], [1, 1, 0], [1, 1, -1], [-1, 1, -1]), { fill: alpha(glassy, 0.1), ...line }); for (const s of [-1, 1]) g.poly(q([s, -1, 0], [s, 1, 0], [s, 1, -1], [s, -1, -1]), { fill: alpha(glassy, 0.08), ...line }); g.poly(q([-1, 1, h], [1, 1, h], [1, 1, -1], [-1, 1, -1]), { fill: g.linear(...q([0, 1, h], [0, 1, -1]), [[0, alpha(tint, 0.6)], [1, alpha(shade(tint, -0.4), 0.8)]]) }); return; }
    const S = q([-1, -1, h], [1, -1, h], [1, 1, h], [-1, 1, h]); g.poly(S, { fill: g.linear(S[3], S[1], [[0, alpha(mix(tint, look.light, 0.35), 0.34)], [0.5, alpha(tint, 0.3)], [1, alpha(tint, 0.42)]]), stroke: mix(tint, look.paper, 0.45), width: 1 });
    g.poly(q([-1, -1, h], [1, -1, h], [1, -1, -1], [-1, -1, -1]), { fill: g.linear(...q([0, -1, h], [0, -1, -1]), [[0, alpha(tint, 0.34)], [1, alpha(tint, 0.62)]]) }); g.poly(q([-1, -1, 0], [1, -1, 0], [1, -1, -1], [-1, -1, -1]), { fill: alpha(glassy, 0.06), ...line, width: 1.5 }); g.line(q([-1, -1, 0], [-1, 1, 0], [1, 1, 0], [1, -1, 0], [-1, -1, 0]), { ...line, width: 1.8 }); g.poly(q([-0.93, -1, -0.06], [-0.88, -1, -0.06], [-0.92, -1, -0.92], [-0.97, -1, -0.92]), { fill: look.paper, alpha: 0.2 }); g.poly(q([-0.86, -1, -0.06], [-0.845, -1, -0.06], [-0.885, -1, -0.92], [-0.9, -1, -0.92]), { fill: look.paper, alpha: 0.14 });
  }, { layer });
}
/** A finished print lying flat, around 0,0: w by h with a white border, and draw(g) for the picture inside [x, y, w, h]. Works on the page or inside a decal. */
export function print(g, look, { w = 150, h = 100, border = 6, lift = 1, draw } = {}) {
  const W = w + 2 * border, H = h + 2 * border, B = [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]];
  if (lift) for (const [k, a] of [[1, 0.28], [2, 0.2], [3.4, 0.14], [5, 0.08]]) g.rect(-W / 2 + k * 0.5 * lift, -H / 2 + k * 0.9 * lift, W, H, { fill: look.shadow, alpha: a, r: 1 + k });
  g.poly(B, { fill: g.linear(B[0], B[2], [[0, shade(look.paper, 0.25)], [0.6, look.paper], [1, shade(look.paper, -0.1)]]), stroke: look.edge, width: 1 }); draw?.(g, [-w / 2, -h / 2, w, h]); return g.rect(-w / 2, -h / 2, w, h, { stroke: look.edge, width: 0.7, alpha: 0.7 });
}
/** A contact sheet: strips of film printed at their own size on one piece of black-printed paper. rows: [[{ shot, crop, dev, label }, ...], ...] of up to six frames. Gives the middle of each frame. */
export const contactAt = (rows, r, c) => { const n = Math.max(...rows.map((q) => q.length)); return [(c - (n - 1) / 2) * 38, (r - (rows.length - 1) / 2) * 37.5]; };
export function contact(g, look, rows, { tone = tones(look, { gray: 1 }), margin = 9, alpha: a = 1 } = {}) {
  const n = Math.max(...rows.map((q) => q.length)), W = n * 38 + 2 * margin, H = rows.length * 37.5 + 2 * margin, black = mix(look.edge, look.dusk, 0.1), clear = mix(black, look.silver, 0.13), v = g.env.view, sans = { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: look.paper };
  return g.with({ alpha: a }, () => { g.rect(-W / 2 + 1.2, -H / 2 + 2.2, W, H, { fill: look.shadow, alpha: 0.5 }).rect(-W / 2, -H / 2, W, H, { fill: look.paper, stroke: look.edge, width: 1 }).rect(-W / 2 + 3, -H / 2 + 3, W - 6, H - 6, { fill: black });
    rows.forEach((row, r) => { const y = contactAt(rows, r, 0)[1], x0 = -(n * 38) / 2, wide = row.length * 38; g.rect(x0, y - 17.5, wide, 35, { fill: clear }); const holes = range(Math.floor(wide / 4.75), (i) => [-14, 14].map((q) => rounded2([[x0 + i * 4.75 + 1.4, y + q - 1.4], [x0 + i * 4.75 + 3.4, y + q - 1.4], [x0 + i * 4.75 + 3.4, y + q + 1.4], [x0 + i * 4.75 + 1.4, y + q + 1.4]], 0.45))).flat(); g.poly(holes, { fill: black });
      row.forEach((F, c) => { const [x] = contactAt(rows, r, c), box = [x - 18, y - 12, 36, 24]; if (F.draw) g.with({ at: [x, y] }, () => F.draw(g)); else photo(g, look, F.shot, box, { crop: F.crop, tone: F.tone ?? tone, alpha: F.dev ?? 1 }); if (F.label) g.type(F.label, [x - 12, y + 16.35], 1.8, sans).type("PRIMITIVES 400", [x + 7, y + 16.35], 1.5, { ...sans, alpha: 0.7, track: 0.2 }); }); }); });
}

// ---- 8. Light and frames
/** Light passing from one opening to the next. A and B are outlines in space ([[x, y, z], ...]). o: { strength, color, layer, streaks: how many bright threads, t: the clock, for dust, soft: true when it fades toward B, from: true when it fades in from A } */
export function shaft(w, look, A, B, o = {}) {
  const { strength = 0.5, color = look.light, streaks = 9, t = 0, soft = false, from = false, dust: motes = 40 } = o, { g } = w; if (strength < 0.004 || A.length < 3 || B.length < 3) return w;
  const c3 = (P) => [0, 1, 2].map((i) => P.reduce((s, q) => s + q[i], 0) / P.length), a = c3(A), b = c3(B);
  return w.paint(a, () => {
    const pa = A.map((q) => w.p(q)), pb = B.map((q) => w.p(q)), hull = hullOf([...pa, ...pb]), m0 = w.p(a), m1 = w.p(b), s = strength, st = (k) => [[0, alpha(color, from ? 0 : s * k)], [0.22, alpha(color, s * k * (from ? 0.7 : 1))], [0.8, alpha(color, s * k * (soft ? 0.4 : 0.92))], [1, alpha(color, soft ? 0 : s * k * 0.88)]], fill = (k) => g.linear(m0, m1, st(k));
    g.poly(hull, { fill: fill(0.62), blend: "screen" }); g.poly(pb, { fill: alpha(color, soft ? 0 : s * 0.4), blend: "screen" });
    const reach = (P, c) => { const a = P.map((q) => Math.atan2(q[1] - c[1], q[0] - c[0])); return (u) => { const w = u * TAU - Math.PI; let best = c, r = 0; for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, d = [Math.cos(w), Math.sin(w)], e = sub(P[j], P[i]), f = sub(P[i], c), k = d[0] * e[1] - d[1] * e[0]; if (Math.abs(k) < 1e-9) continue; const t0 = (f[0] * e[1] - f[1] * e[0]) / k, v = (f[0] * d[1] - f[1] * d[0]) / k; if (v >= -1e-6 && v <= 1.000001 && t0 > r) { r = t0; best = add(c, d, t0); } } return a.length ? best : c; }; }, ra = reach(pa, m0), rb = reach(pb, m1), at = (P, u) => (P === pa ? ra(u) : rb(u));
    g.with({ blend: "screen" }, () => { for (let i = 0; i < streaks; i++) { const u = (i + 0.5) / streaks, k = 0.25 + 0.7 * hash(i, 71), P0 = mid(m0, at(pa, u), k), P1 = mid(m1, at(pb, u), k); g.line([P0, P1], { stroke: fill(0.9), thick: Math.hypot(...sub(pb[0], m1)) * (0.02 + 0.05 * hash(i, 72)), alpha: 0.55, cap: "butt" }); } });
    for (let i = 0; i < motes; i++) { const u = hash(i, 73), v = hash(i, 74), k = Math.sqrt(hash(i, 75)) * 0.94, q = mid(mid(m0, at(pa, u), k), mid(m1, at(pb, u), k), (v + t * 0.012 * (0.5 + hash(i, 76))) % 1), f = Math.sin(((v + t * 0.012 * (0.5 + hash(i, 76))) % 1) * Math.PI); g.dot(q, 0.6 + 1.1 * hash(i, 77), look.paper, { alpha: s * f * (0.4 + 0.5 * hash(i, 78)) }); }
  }, { layer: o.layer ?? 0, nudge: o.nudge });
}
/** Light falling as separate bits onto a level patch. box: [x0, y0, x1, y1], z0 the top and z1 where they land. n bits, t the clock. rate: how often each one falls, in times a second */
export function rain(w, look, { box: [x0, y0, x1, y1], z0, z1, n = 60, t = 0, rate = 0.5, size = 1, strength = 1, color = look.light, layer = 0 }) {
  const { g } = w; if (strength < 0.004) return w;
  return w.paint([(x0 + x1) / 2, (y0 + y1) / 2, z0], () => g.with({ blend: "screen" }, () => { const H = z0 - z1; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, hash(i, 81)), y = lerp(y0, y1, hash(i, 82)), u = (hash(i, 83) + t * rate * (0.75 + 0.5 * hash(i, 84))) % 1, z = z0 - H * u, tail = Math.min(H * 0.16, z0 - z), a = strength * Math.min(1, u * 5) * (u > 0.96 ? (1 - u) / 0.04 : 1), p = w.p([x, y, z]), q = w.p([x, y, z + tail]); g.line([p, q], { stroke: g.linear(p, q, [[0, alpha(color, a)], [1, alpha(color, 0)]]), width: 2.2 * size }); g.dot(p, 2.4 * size, look.paper, { alpha: a }); } }), { layer });
}
/** The edges of a picture as a photographer sees them: a bright line with heavier corners. box: [x, y, w, h]. thirds: 0-1 */
export function frame(g, look, [x, y, w, h], { color = look.paper, width = 1.4, alpha: a = 1, corner = 0.14, thirds: t = 0 } = {}) {
  const c = Math.min(w, h) * corner; if (a < 0.004) return g; g.rect(x, y, w, h, { stroke: color, width, alpha: a * 0.75 });
  if (corner) g.line([[[x, y + c], [x, y], [x + c, y]], [[x + w - c, y], [x + w, y], [x + w, y + c]], [[x + w, y + h - c], [x + w, y + h], [x + w - c, y + h]], [[x + c, y + h], [x, y + h], [x, y + h - c]]], { stroke: color, width: width * 2.6, alpha: a, cap: "butt", join: "miter" });
  if (t > 0) thirds(g, look, [x, y, w, h], { color, alpha: a * t }); return g;
}
/** The two upright and two level lines that cut a frame into thirds. */
export function thirds(g, look, [x, y, w, h], { color = look.light, width = 1.2, alpha: a = 1 } = {}) { return g.line([1, 2].flatMap((i) => [[[x + (w * i) / 3, y], [x + (w * i) / 3, y + h]], [[x, y + (h * i) / 3], [x + w, y + (h * i) / 3]]]), { stroke: color, width, alpha: a, cap: "butt" }); }
/** A line of red wax pencil through points, as an editor marks a contact sheet. thick in mm. upto: 0-1 how much of it is drawn. */
export function pencil(g, look, pts, { thick = 0.9, color = look.leather, upto: u = 1, alpha: a = 1, closed = false } = {}) {
  const P0 = through(pts, 14, closed), P1 = closed ? [...P0, P0[0]] : P0, n = Math.max(2, Math.ceil(P1.length * clamp(u))), q = P1.slice(0, n).map((p, i) => add(p, [wobble(i * 0.35, 3) * thick * 0.14, wobble(i * 0.35, 4) * thick * 0.14])); if (u <= 0 || a < 0.004) return g;
  return g.with({ alpha: a }, () => { g.line(q, { stroke: color, thick, alpha: 0.92 }); for (let k = 0; k < 4; k++) g.line(q.map((p, i) => add(p, [wobble(i * 0.6, 20 + k) * thick * 0.42, wobble(i * 0.6, 30 + k) * thick * 0.42])), { stroke: k % 2 ? shade(color, 0.22) : shade(color, -0.2), thick: thick * 0.16, alpha: 0.5 }); });
}
/** A box as pencil points, drawn by hand: a little past its corners. */
export const pencilBox = ([x, y, w, h], out = 1.2) => [[x - out, y - out * 0.4], [x + w * 0.5, y - out], [x + w + out * 0.7, y - out * 0.8], [x + w + out, y + h * 0.5], [x + w + out * 0.6, y + h + out], [x + w * 0.45, y + h + out * 0.8], [x - out * 0.8, y + h + out], [x - out, y + h * 0.45], [x - out * 0.5, y - out * 1.6]];

// ---- 9. The place as solids, for views from the side or from above. One unit is k meters; z is up, and y runs away from the reader when yaw is 0.
/** The lighthouse, as in the photograph: 32 meters of tower on 5 meters of rock. at: where the foot of the tower stands. o: { k: units in a meter, rock: true, beam: 0-1, aim: degrees the beam points, layer } */
export function lighthouse(w, look, { at = [0, 0, 0], k = 1, rock = true, beam = 0, aim = 200, layer = 0 } = {}) {
  return nest(w, at, (n) => {
    const { g } = n, r = (y) => lerp(3.3, 2.15, (y / 22) ** 0.85), cuts = [0, 4.8, 9.4, 13.8, 18, 21.6], stone = mix(look.edge, look.sea, 0.45), up = n.eye[2] >= 0 ? 1 : -1, ring = (R, z) => ({ r: R, z });
    if (rock) n.extrude({ shape: range(22, (i) => { const a = (i / 22) * TAU, q = 11 + 3.4 * wobble(i * 1.7, 9) + 2 * hash(i, 91); return [q * 1.25 * Math.cos(a) + 2.4, q * 0.85 * Math.sin(a)]; }), h: 3.4, taper: 0.8, at: [0, 0, -3.4], color: stone, layer: 0 });
    for (let i = 0; i < 5; i++) n.lathe({ profile: [[r(cuts[i]), cuts[i]], [r((cuts[i] + cuts[i + 1]) / 2), (cuts[i] + cuts[i + 1]) / 2], [r(cuts[i + 1]), cuts[i + 1]]], color: i % 2 ? look.leather : look.paper, layer: up * (1 + i) });
    const steel = mix(look.silver, look.sea, 0.4); n.lathe({ profile: [[2.2, 21.6], [3.1, 22.7]], color: steel, layer: up * 7 }); n.cylinder({ at: [0, 0, 22.7], r: 3.1, h: 0.14, color: steel, layer: up * 7.2 }); n.cylinder({ at: [0, 0, 22.8], r: 1.75, h: 2.1, color: look.paper, layer: up * 8 });
    n.cylinder({ at: [0, 0, 24.9], r: 1.55, h: 3.2, color: look.light, layer: up * 9, gloss: 0.6 }); n.line(range(9, (i) => { const a = (i / 9) * TAU; return [[1.57 * Math.cos(a), 1.57 * Math.sin(a), 24.9], [1.57 * Math.cos(a), 1.57 * Math.sin(a), 28.1]]; }).filter(([q]) => q[0] * n.eye[0] + q[1] * n.eye[1] > 0), { stroke: look.edge, width: 1, layer: up * 9.2 });
    const rail = (z) => range(41, (i) => [3 * Math.cos((i / 40) * TAU), 3 * Math.sin((i / 40) * TAU), z]); n.line([rail(24.1), ...range(16, (i) => [[3 * Math.cos((i / 16) * TAU), 3 * Math.sin((i / 16) * TAU), 22.8], [3 * Math.cos((i / 16) * TAU), 3 * Math.sin((i / 16) * TAU), 24.1]])], { stroke: look.edge, width: 0.9, layer: up * 9.4 });
    n.lathe({ profile: [[1.95, 28.1], [1.75, 28.7], [1.15, 29.5], [0.35, 29.9], [0.05, 30]], color: look.leather, layer: up * 10 }); n.sphere({ at: [0, 0, 30.2], r: 0.36, color: look.brass, layer: up * 11 });
    if (beam > 0) n.paint([0, 0, 26.6], () => { const c = n.p([0, 0, 26.6]), R = Math.hypot(...sub(n.p([1, 0, 0]), n.p([0, 0, 0]))) || 1; for (const s of [0, 180]) { const a = rad(aim + s), e = [70 * Math.cos(a), 70 * Math.sin(a), 26.6], o = [-5 * Math.sin(a), 5 * Math.cos(a), 0]; g.poly([n.p([0, 0, 27.2]), n.p(add3(e, o)), n.p(add3(e, o, -1)), n.p([0, 0, 26])], { fill: g.linear(c, n.p(e), [[0, alpha(look.light, 0.7 * beam)], [0.4, alpha(look.light, 0.25 * beam)], [1, alpha(look.light, 0)]]), blend: "screen" }); } g.circle(c, 9 * R, { fill: g.radial(c, 9 * R, [[0, alpha(look.paper, 0.9 * beam)], [0.2, alpha(look.light, 0.5 * beam)], [1, alpha(look.light, 0)]]), blend: "screen" }); }, { layer: up * 12 });
  }, { k, layer });
}
/** The person in the red coat, 1.8 meters tall, and the dog. at: under their feet. o: { k: units in a meter, dog: true, layer } */
export function walker(w, look, { at = [0, 0, 0], k = 1, dog = true, layer = 0 } = {}) {
  return nest(w, at, (n) => {
    const dark = mix(look.edge, look.sea, 0.3), up = n.eye[2] >= 0 ? 1 : -1; for (const s of [-1, 1]) n.cylinder({ at: [s * 0.11, 0, 0], r: 0.085, h: 0.6, color: dark, n: 20, layer: up }); n.lathe({ profile: [[0.33, 0.42], [0.27, 0.9], [0.27, 1.3], [0.2, 1.45], [0.09, 1.52]], color: look.leather, n: 36, layer: up * 2 }); n.cylinder({ at: [0, 0, 1.43], r: 0.16, h: 0.09, color: look.paper, n: 24, layer: up * 3 }); n.sphere({ at: [0, 0, 1.63], r: 0.12, color: mix(look.brass, look.light, 0.35), layer: up * 4 }); n.lathe({ profile: [[0.135, 1.64], [0.125, 1.73], [0.06, 1.8], [0.01, 1.81]], color: look.paper, n: 24, layer: up * 5 });
    if (dog) { const c = mix(look.brass, look.light, 0.25); n.lathe({ at: [0.72, 0, 0], profile: [[0.17, 0], [0.18, 0.18], [0.1, 0.42], [0.01, 0.46]], color: c, n: 26, layer: up * 2 }); n.sphere({ at: [0.72, -0.03, 0.47], r: 0.115, color: c, layer: up * 3 }); for (const s of [-1, 1]) n.cone({ at: [0.72 + s * 0.065, -0.02, 0.54], r: 0.04, h: 0.12, color: shade(c, -0.2), n: 12, layer: up * 4 }); }
  }, { k, layer });
}
/** The film seen a thousand times closer: flat crystals of silver salt. box: [x, y, w, h]; size: about how wide one is; hit(i, [x, y]): 0-1 how much light it caught (from half a hit it carries a
 *  speck of silver, colored light); dev: 0-1 the developer turns the crystals with a speck to black silver; fix: 0-1 the fixer washes the others away */
export function crystals(g, look, [x, y, w, h], { size = 12, hit = () => 0, dev = 0, fix = 0, alpha: a = 1 } = {}) {
  const nx = Math.ceil(w / size), ny = Math.ceil(h / size), black = mix(look.edge, look.silver, 0.1);
  return g.with({ alpha: a }, () => { for (let i = 0; i < nx * ny; i++) {
    const c = [x + ((i % nx) + 0.5 + (hash(i, 61) - 0.5) * 0.5) * (w / nx), y + (Math.floor(i / nx) + 0.5 + (hash(i, 62) - 0.5) * 0.5) * (h / ny)], r = size * (0.36 + 0.26 * hash(i, 63)), t = hash(i, 64) * TAU, cut = 0.35 + 0.6 * hash(i, 65), H = clamp(hit(i, c)), struck = H >= 0.5, gone = struck ? smooth(clamp(dev * 1.6 - 0.6 * hash(i, 66))) : 0, keep = struck ? 1 : 1 - smooth(clamp(fix * 1.5 - 0.5 * hash(i, 67)));
    if (keep < 0.01) continue; const tri = [0, 1, 2].flatMap((k) => { const m = t + (k / 3) * TAU, e = 0.52 * cut; return [polar(r, m - e, c), polar(r, m + e, c)]; }), inner = tri.map((q) => mid(c, q, 0.72)), tone0 = mix(look.film, look.paper, 0.15 + 0.4 * hash(i, 68));
    g.with({ alpha: keep }, () => { g.poly(tri, { fill: g.linear(polar(r, -2.2, c), polar(r, 0.9, c), [[0, shade(tone0, 0.2)], [1, shade(tone0, -0.26)]]), stroke: look.edge, width: 1, alpha: 1 - gone }).poly(inner, { stroke: shade(tone0, 0.4), width: 0.9, alpha: 0.7 * (1 - gone) });
      if (H > 0 && gone < 1) { const s = polar(r * 0.42, t * 1.7, c), m = Math.max(1, Math.round(H * 4)); g.glow?.(s, r * 0.5 * H, look.light, 0.5 * H * (1 - gone)); for (let k = 0; k < m; k++) g.circle(polar(r * 0.075 * (m > 1 ? 1 : 0), (k / m) * TAU, s), r * 0.07, { fill: look.light, stroke: look.edge, width: 0.6, alpha: 1 - gone }); }
      if (gone > 0) { const knot = through(range(15, (k) => polar(r * (0.3 + 0.68 * hash(i * 31 + k, 69)), t + k * 2.4, c)), 6, true); g.poly(tri, { fill: black, alpha: gone * 0.9 }).line([...knot, knot[0]], { stroke: mix(black, look.silver, 0.32), thick: r * 0.09, alpha: gone * 0.8 }); } });
  } });
}
