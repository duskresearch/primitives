// A dark room, three lamps, one white wall, and a branch in the way. Room units: x along the wall, y away from the reader, z up.
// The wall stands at y 0 and the lamps at y -FAR. Every circle and every shadow is thrown through its own lamp onto that plane.
import { TAU, arc, clamp, hash, hit, lerp, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cone, coneCatch, light } from "./parts.mjs";

const FAR = 560, FLOOR = -330, SPOT = 470; // the light never reaches farther than SPOT from the middle of the wall
const NM = [640, 530, 450], KINDS = ["L", "M", "S"], POWER = [2.165, 0.539, 1.541]; // the strengths at which the three lamps set off all three kinds of cell equally
const LAMPS = [{ at: [-290, -FAR, -60], to: [-74, -46], key: "red" }, { at: [0, -FAR, 70], to: [0, 78], key: "green" }, { at: [290, -FAR, -60], to: [74, -46], key: "blue" }];
/** The lamps as they are aimed now. wide 0: three circles that cross. wide 1: opened up and all aimed at the same spot. */
const aimed = (s) => LAMPS.map((l) => ({ ...l, aim: [l.to[0] * lerp(1, 0.16, s.wide), 0, lerp(l.to[1], 26 + l.to[1] * 0.16, s.wide)], r: lerp(205, 292, s.wide) }));
// What stays of the wall's white when one lamp cannot reach it: without red, without green, without blue. Multiplied together they give the other four colors.
const WHITE = "#f5f1e4", LESS = [[0.15, 0.8, 0.85], [0.88, 0.32, 0.72], [0.99, 0.81, 0.27]];

const len3 = (v) => Math.hypot(...v), sub3 = (a, b) => a.map((v, i) => v - b[i]), nrm = (v) => { const l = len3(v) || 1; return v.map((q) => q / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Where the line from a lamp through a point meets the wall, as [x, -z], and how far that spot moves when the lamp does. */
const thrown = (L, [x, y, z]) => { const k = -L[1] / (y - L[1]); return [L[0] + (x - L[0]) * k, -(L[2] + (z - L[2]) * k), 1 - k]; };
/** Two directions square to the way a lamp points. */
const across = (l) => { const d = nrm(sub3(l.aim, l.at)), u = nrm(cross(d, [0, 0, 1])); return { d, u, v: cross(u, d) }; };
const around = (l, dist, r, a) => { const { d, u, v } = across(l); return l.at.map((q, i) => q + d[i] * dist + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * r); };
const poolOf = (l) => range(72, (i) => { const L = len3(sub3(l.aim, l.at)); return thrown(l.at, around(l, L * 0.5, l.r * 0.5, (i / 72) * TAU)); });

/** The same circle of light as an ellipse: its middle, half its length and width, and its slant. */
function oval(pool) {
  let A = 0, cx = 0, cy = 0, xx = 0, yy = 0, xy = 0; const o = pool[0], q = pool.map(([x, y]) => [x - o[0], y - o[1]]);
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], k = a[0] * b[1] - b[0] * a[1]; A += k / 2; cx += ((a[0] + b[0]) * k) / 6; cy += ((a[1] + b[1]) * k) / 6; xx += ((a[0] ** 2 + a[0] * b[0] + b[0] ** 2) * k) / 12; yy += ((a[1] ** 2 + a[1] * b[1] + b[1] ** 2) * k) / 12; xy += ((2 * a[0] * a[1] + a[0] * b[1] + b[0] * a[1] + 2 * b[0] * b[1]) * k) / 24; });
  cx /= A; cy /= A; xx = xx / A - cx * cx; yy = yy / A - cy * cy; xy = xy / A - cx * cy; const m = (xx + yy) / 2, d = Math.hypot((xx - yy) / 2, xy);
  return { at: [o[0] + cx, o[1] + cy], scale: [2 * Math.sqrt(m + d), 2 * Math.sqrt(m - d)], rot: Math.atan2(2 * xy, xx - yy) / 2 };
}

// ---- The branch: long leaves on a stem and its twig. Points are [x, y, z] from the mouth of the vase.
const LEAF = [[0, 0], [0.1, 0.1], [0.3, 0.185], [0.52, 0.18], [0.76, 0.1], [1, 0]];
const leafShape = (at, dir, size, fold) => { const c = Math.cos(dir), s = Math.sin(dir), side = (k) => through(LEAF.map(([a, b]) => [a, b * k]), 4), put = ([a, b]) => { const bend = 0.12 * a * a; return [at[0] + size * (a * c - (b + bend) * s), at[1] + fold * a * size * 0.35, at[2] + size * (a * s + (b + bend) * c)]; }; return { up: side(1).map(put), down: side(-1).map(put), rib: range(9, (i) => put([i / 8, 0])) }; };
const STEMS = [
  { line: [[0, 0, -70], [-4, 0, 30], [-16, 0, 104], [4, 10, 190], [58, 22, 262]], n: 6, from: 0.36, big: 88 },
  { line: [[-9, 0, 56], [-34, -8, 96], [-78, -20, 132], [-112, -28, 178]], n: 3, from: 0.42, big: 72 },
].map(({ line: l, n, from, big }, k) => {
  const line = through(l, 14), leaves = [];
  for (let i = 0; i <= n; i++) { const j = Math.min(line.length - 2, Math.round(lerp(from, 1, i / n) * (line.length - 1))), p = line[j], q = line[j + 1], a = Math.atan2(q[2] - p[2], q[0] - p[0]), side = (i + k) % 2 ? 1 : -1; leaves.push(leafShape(p, i === n ? a : a + side * (0.78 + 0.2 * hash(i, k + 30)), lerp(big, big * 0.68, i / n), i === n ? 0.2 : side * 0.5)); }
  return { line, leaves };
});
const VASE = [[24, 0], ...through([[26, 0], [37, 12], [42, 30], [36, 52], [20, 74], [12, 94], [11, 114], [16, 128]], 6)], MOUTH = 128, FOOT = -214;
/** The color of the wall where all three circles cross, in words. */
const lit = (s) => { const on = LAMPS.map((l) => s[l.key]), hi = Math.max(...on), low = Math.min(...on), k = on.map((v) => (v > 0.5 * hi ? 1 : 0)).join(""); return hi < 0.08 ? "dark" : low > 0.9 * hi ? "white" : (k !== "111" && low > 0.12 * hi ? "pale " : "") + { 111: "nearly white", 110: "yellow", 101: "pink", "011": "blue-green", 100: "red", "010": "green", "001": "blue" }[k]; };

export default {
  ask: "How can red, green and blue light make white?",
  live: true, still: 0.4,
  opening: { yaw: 0, pitch: 0, red: 1, green: 1, blue: 1, wide: 0, near: 120, plant: 0, beams: 0, cells: 0 },
  frame: [-300, -230, 600, 420], tall: [-230, -260, 460, 560],
  title: { set: { plant: 1, wide: 1, yaw: -26, pitch: 5 }, frame: [-275, -300, 548, 506], room: [0.54, 0, 1, 1], tall: [-230, -310, 430, 560] },
  beats: [
    { say: "Three lamps point at a white wall in a dark room. Only the red one is on.", at: "tl", set: { yaw: -45, pitch: 20, green: 0, blue: 0, beams: 1 }, frame: [-706, -262, 960, 690], tall: [-450, -215, 712, 870] },
    { say: "Turn on the green one too. Where the two circles cross, the wall turns yellow.", at: "r", set: { blue: 0 }, frame: [-280, -290, 500, 500], tall: [-230, -290, 460, 520] },
    { say: "The wall sends both lights on to your eye, still red and still green. At the back of the eye, two kinds of color cell answer at once, and you see yellow.", at: "r", set: { blue: 0, cells: 1 }, frame: [-250, -150, 560, 300], tall: [-190, -290, 380, 580] },
    { say: "Blue turns it white.", size: "l", at: "r", set: {}, frame: [-120, -215, 440, 400], tall: [-150, -180, 300, 360] },
    { say: "Now each of the three kinds of cell answers as much as it does in sunlight, so to your eye this is white.", at: "r", set: { cells: 1 }, frame: [-250, -150, 560, 300], tall: [-190, -290, 380, 580] },
    { say: "Put a branch in the light. The lamps stand in different places, so each one throws its own shadow.", at: "tl", set: { yaw: -45, pitch: 20, beams: 0.55, plant: 1, wide: 1 }, frame: [-706, -262, 960, 690], tall: [-450, -215, 712, 870] },
    { say: "Every shadow is missing one light. Block the red and you see green with blue. Block the green and you see red with blue. Block the blue and you see yellow.", at: "bl", flood: WHITE, set: { plant: 1, wide: 1, yaw: -14, pitch: 2, near: 120 }, frame: [-190, -262, 400, 196], tall: [-90, -270, 220, 280] },
    { say: "Push the branch close and its shadows draw together. Around them all three lights land, all three kinds of cell answer, and you see white.", at: "r", set: { plant: 1, wide: 1, yaw: -14, pitch: 4, near: 30 }, frame: [-330, -300, 710, 560], tall: [-230, -310, 460, 560] },
  ],
  play: { say: "One lamp leaves the wall yellow when it goes out, and one leaves it pink. Find them. Then slide the branch until its shadows part.", at: "tl", set: { yaw: -45, pitch: 20, beams: 0.55, near: 150 }, frame: [-706, -262, 960, 690], tall: [-450, -215, 712, 870] },
  handles: [
    { key: "near", min: 14, max: 240, label: "Distance from the wall to the branch", value: (s) => { const apart = (290 * s.near) / (84 * FAR); return `The branch is ${Math.round((s.near / FAR) * 100)} percent of the way to the lamps, and the shadows of its vase ${apart < 0.3 ? "hide behind it" : apart < 1 ? "overlap" : "stand apart"}`; }, from: 9, at: (s, env) => view(s, env).p([0, -s.near, FOOT + 34]) },
    ...LAMPS.map((l, i) => ({ key: l.key, min: 0, max: 1, label: `Brightness of the ${l.key} lamp`, value: (s) => `The ${l.key} lamp is at ${Math.round(s[l.key] * 100)} percent, and the wall looks ${lit(s)}`, from: 9, at: (s, env) => view(s, env).p(knob(aimed(s)[i], s[l.key])) })),
  ],
  thumb: 0, strip: [2, 4, 6, 7],
  draw(g, s, env) {
    // Into the light: the camera runs at the wall until its color fills the page, and then that color draws aside like a curtain.
    const c = s.cells, [x0, y0, x1, y1] = env.view, near = smooth(clamp((c - 0.14) / 0.35));
    if (c >= 0.5) return eyeSide(g, s, env, smooth(clamp((c - 0.5) / 0.46)));
    if (near <= 0) return room(g, s, env);
    const C = view(s, env).p([0, 0, 18]), k = 7.5 ** near, V = [lerp(C[0], (x0 + x1) / 2, near), lerp(C[1], (y0 + y1) / 2, near)];
    g.with({ at: [V[0] - C[0] * k, V[1] - C[1] * k], scale: k }, () => room(g, s, env));
  },
  notes: {
    answer: "Your eye has three kinds of color cell. Red light sets off mostly one kind, and blue light mostly another. Green light sets off the third most, though the red kind answers too. When all three land on one spot in the right amounts, each kind answers as much as it does in sunlight, so you see white.",
    meet: [["Theater stages", "Lamps with colored filters cross on the actors. With all of them on, the light on a face looks white, and the shadows behind it are colored."], ["Color television", "Older sets drew each picture three times at once, in glowing red, green and blue dots."], ["An early color photograph, 1861", "James Clerk Maxwell had a tartan ribbon photographed three times, through red, green and blue filters, and threw the three pictures onto one screen."]],
    number: ["3", "Kinds of cone cell in most human eyes. That is why three lamps are enough. Many birds have four kinds."],
    wrong: ["Mixing more colors always makes them darker.", "That is colored paint. Each color takes some light away, so a mix of many looks dark. A lamp brings light, so each one you add leaves more."],
    about: { name: "Additive color", wiki: "https://en.wikipedia.org/wiki/Additive_color" }, see: ["optics/cone-cells", "color/additive-color", "color/subtractive-color", "optics/dispersion"],
  },
};
/** On a phone the camera climbs behind the lamps, so the room runs up the page. */
const view = (s, env, g, at = [0, 0]) => { const k = env.tall ? clamp((-s.yaw - 26) / 19) : 0; return space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: lerp(s.yaw, -11, k), pitch: lerp(s.pitch, 38, k), at }); };
/** The end of the small lever on the side of a lamp. Up is full on. */
const knob = (l, on) => { const a = lerp(-0.9, 0.9, on), c = around(l, -58, 50, 0), { d } = across(l); return [c[0] - d[0] * 30 * Math.cos(a) , c[1] - d[1] * 30 * Math.cos(a), c[2] + 34 * Math.sin(a)]; };
const paint = (c) => `rgb(${c.map((v) => Math.round(clamp(v) * 255)).join(",")})`, power = (c, k) => c.map((v) => v ** k);

function room(g, s, env) {
  const { look } = env, w = view(s, env, g), lamps = aimed(s), pools = lamps.map(poolOf), on = LAMPS.map((l) => s[l.key]), full = LESS.map((c, i) => c.map((v) => lerp(v, 1, on[i]))), dark = [0, 1, 2].map((j) => full.reduce((m, c) => m * c[j], 1));
  const p = s.plant > 0.36, box = [[-SPOT, -SPOT], [SPOT, -SPOT], [SPOT, -FLOOR], [-SPOT, -FLOOR]], wall = [[-1900, -1100], [1900, -1100], [1900, -FLOOR], [-1900, -FLOOR]];
  const eight = (v) => Math.round(v * 255) / 255, unlit = paint([0, 1, 2].map((j) => LESS.reduce((m, c, i) => eight(eight(m * eight(full[i][j])) * eight(c[j] / full[i][j])), parseInt(WHITE.slice(1 + 2 * j, 3 + 2 * j), 16) / 255))); // rounded as the canvas rounds, so the lit part has no visible border
  const tint = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255 * dark[(i - 1) / 2]); return "#" + v.map((q) => Math.round(clamp(q * glow) * 255).toString(16).padStart(2, "0")).join(""); };
  const aside = carried(s), glow = lerp(1, 0.4, smooth(clamp(aside / 420))), at = (q) => [q[0] + aside, -s.near + q[1], q[2] + FOOT + MOUTH];

  w.face([[-1900, 0, FLOOR], [1900, 0, FLOOR], [1900, -2400, FLOOR], [-1900, -2400, FLOOR]], { fill: look.ground, edge: null, layer: 0.5 });
  // the wall: white, then each lamp takes away what it fails to light
  w.decal([0, 0, 0], [1, 0, 0], [0, 0, -1], () => {
    g.poly(wall, { fill: unlit });
    g.with({ clip: box }, () => { g.poly(box, { fill: WHITE }); lamps.forEach((l, i) => {
      g.poly(box, { fill: paint(full[i]), blend: "multiply" });
      const less = LESS[i].map((v, j) => v / full[i][j]), O = oval(pools[i]);
      g.with({ at: O.at, rot: O.rot }, () => g.with({ scale: O.scale }, () => g.circle([0, 0], 12, { fill: g.radial([0, 0], 1.02, range(13, (k) => [0.915 + (k / 12) * 0.085, paint(power(less, smooth(k / 12)))])), blend: "multiply" })));
      if (p) {
        const M = 9, lampWide = 5, to = (q) => thrown(l.at, at(q)), shapes = []; // a lamp is wider than a point, so a shadow blurs as the branch leaves the wall
        for (const m of STEMS) { for (const f of m.leaves) shapes.push(hull([...f.up, ...f.down].map(to))); shapes.push(ribbon(m.line.map(to), 2.2)); }
        for (const q of bodies(s)) shapes.push(q.map((v) => thrown(l.at, v)));
        const turned = shapes.map(oneWay), fill = paint(power(less, 1 / M));
        g.with({ clip: pools[i] }, () => { for (let k = 0; k < M; k++) { const r = lampWide * Math.sqrt((k + 0.5) / M), dx = r * Math.cos(k * 2.4), dz = r * Math.sin(k * 2.4); g.poly(turned.map((q) => q.map(([x, y, f]) => [x + dx * f, y - dz * f])), { fill, blend: "multiply" }); } });
      }
    }); });
    g.poly(box, { stroke: unlit, width: 3 });
    // the wall fades into the dark room, and a skirting board runs along its foot
    g.poly(wall, { fill: g.radial([0, -10], 900, [[0, alpha(look.ground, 0)], [0.32, alpha(look.ground, 0)], [1, alpha(look.ground, 0.94)]]) });
    g.poly([[-1900, -FLOOR - 34], [1900, -FLOOR - 34], [1900, -FLOOR], [-1900, -FLOOR]], { fill: alpha(look.edge, 0.4) }).line([[[-1900, -FLOOR - 34], [1900, -FLOOR - 34]], [[-1900, -FLOOR], [1900, -FLOOR]]], { stroke: look.edge, width: 1.2 });
  }, { layer: 1 });

  const shine = s.beams * smooth(clamp((s.beams - 0.35) / 0.2)); // the beams come on once the lamps stand still
  if (shine > 0) w.paint([0, 0, 0], () => lamps.forEach((l, i) => {
    const mouth = range(40, (k) => w.p(around(l, 4, 30, (k / 40) * TAU))), pool = pools[i].map(([x, y]) => w.p([x, 0, -y])), a = w.p(l.at), b = w.p(l.aim), ax = Math.atan2(b[1] - a[1], b[0] - a[0]), off = (q, o) => -(q[0] - o[0]) * Math.sin(ax) + (q[1] - o[1]) * Math.cos(ax);
    const wide = (ps, o) => { const v = ps.map((q) => off(q, o)); return [ps[v.indexOf(Math.min(...v))], ps[v.indexOf(Math.max(...v))]]; }, [m0, m1] = wide(mouth, a), [p0, p1] = wide(pool, b), face = {};
    // every ray runs on to the far rim of its circle, and the beam thins out on the way as it widens
    const paths = range(13, (k) => { const m = [lerp(m0[0], m1[0], k / 12), lerp(m0[1], m1[1], k / 12)], e = [lerp(p0[0], p1[0], k / 12), lerp(p0[1], p1[1], k / 12)], d = [e[0] - m[0], e[1] - m[1]]; let far = 1; pool.forEach((q, n) => { const h = hit(m, d, q, pool[(n + 1) % pool.length]); if (h) far = Math.max(far, h.t); }); return Object.assign([m, [m[0] + d[0] * far, m[1] + d[1] * far]], { on: [face], index: [1], end: "screen" }); });
    const L = Math.hypot(paths[6][1][0] - paths[6][0][0], paths[6][1][1] - paths[6][0][1]); light(g, look, paths, { color: wavelength(NM[i]), strength: 0.62 * shine * on[i], lines: 0.3, reach: L * 1.02, soft: L * 0.72 });
  }), { layer: 2 });

  if (p) plant(g, w, s, look, tint, at);
  w.done();
  // when the camera moves in on the wall it passes the lamps, one after another
  const [x0, y0, x1, y1] = env.view, far = 1.2 * Math.max(x1 - x0, y1 - y0);
  lamps.forEach((l, i) => { const out = smooth(clamp(1 - (s.beams - i * 0.04) / 0.27)), d = PAST[i]; if (out >= 1) return; const v = view(s, env, g, [d[0] * far * out, d[1] * far * out]); lampSolid(g, v, look, l, i, on[i]); v.done(); });
}

/** Which way each lamp leaves the page: the red one left, the green one down, the blue one down and to the right. */
const PAST = [[-1, 0.3], [-0.3, 1], [0.35, 1]];
/** How far the branch still has to be carried in from the right. Its shadows come along by themselves. */
const carried = (s) => 860 * (1 - smooth(clamp((s.plant - 0.36) / 0.62)));
/** Something turned on a lathe, painted band by band from its far end to its near one, with a smooth round shade. d: the way its axis points. */
function lathed(g, w, { at, d, profile, color, gloss = 0.3, edge, creases = [], drawn = [], end }) {
  const V = w.eye, U = nrm(cross(d, V)), T = cross(U, d), up = T[0] * V[0] + T[1] * V[1] + T[2] * V[2] < 0 ? -1 : 1, W = T.map((v) => v * up), toward = w.faces(d), n = profile.length - 1, hue = typeof color === "function" ? color : () => color;
  const put = (r, z, a) => w.p(at.map((q, i) => q + d[i] * z + (U[i] * Math.cos(a) + W[i] * Math.sin(a)) * r)), rings = profile.map(([r, z]) => range(32, (i) => put(r, z, (i / 32) * TAU))), bands = range(n, (i) => (toward ? i : n - 1 - i)), shapes = bands.map((i) => hull([...rings[i], ...rings[i + 1]]));
  const skip = n > 20 ? 3 : 1; for (let i = 0; i < n; i += skip) g.poly(hull([...rings[i], ...rings[Math.min(n, i + skip)]]), { stroke: edge, width: 2.8, join: "round" });
  bands.forEach((i, j) => {
    const [r0, z0] = profile[i], [r1, z1] = profile[i + 1], R = Math.max(r0, r1), lean = Math.atan2(r0 - r1, z1 - z0), z = (z0 + z1) / 2, normal = (a) => [0, 1, 2].map((q) => (U[q] * Math.cos(a) + W[q] * Math.sin(a)) * Math.cos(lean) + d[q] * Math.sin(lean));
    if (drawn.includes(i)) g.poly(shapes[j], { stroke: edge, width: 2.4, join: "round" });
    g.poly(shapes[j], { fill: g.linear(put(R, z, Math.PI), put(R, z, 0), range(10, (k) => { const a = Math.PI * (1 - k / 9); return [(1 + Math.cos(a)) / 2, w.tone(normal(a), hue(i), gloss)]; })) });
    for (const c of creases) if (c === (toward ? i : i + 1)) g.line(range(25, (k) => put(profile[c][0], profile[c][1], (k / 24) * Math.PI)), { stroke: edge, width: 1.1 });
  });
  if (end) end(rings[toward ? n : 0], put);
}
/** The branch in its vase, on a turned stand. */
function plant(g, w, s, look, tint, at) {
  const leaf = mix(look.iron, look.glass, 0.35), X = carried(s), bark = tint(mix(look.brass, look.iron, 0.4)), clay = tint(look.enamel), top = FOOT + MOUTH;
  w.cylinder({ at: [X, -s.near, FOOT - 9], r: 44, h: 9, color: tint(look.brass), layer: 3.6 }).cylinder({ at: [X, -s.near, FLOOR], r: 6, h: FOOT - 9 - FLOOR, color: tint(look.brass), layer: 3.5 }).cylinder({ at: [X, -s.near, FLOOR], r: 40, h: 8, color: tint(look.iron), layer: 3.4 });
  w.paint([X, -s.near, 0], () => lathed(g, w, { at: [X, -s.near, FOOT], d: [0, 0, 1], profile: VASE, color: clay, gloss: 0.34, edge: tint(look.edge), end: (ring, put) => {
    g.poly(ring, { fill: shade(clay, 0.18), stroke: tint(look.edge), width: 1 }).poly(range(32, (i) => put(13, MOUTH, (i / 32) * TAU)), { fill: shade(clay, -0.72) });
  } }), { layer: 3.8 });
  w.paint([X, -s.near, 0], () => { for (const m of STEMS) {
    const free = m.line.filter((q) => q[2] > 0), L = (m.line[0][2] < 0 ? [[free[0][0], 0, 0], ...free] : free).map((q) => w.p(at(q))); g.line(L, { stroke: tint(look.edge), thick: 4.4 }).line(L, { stroke: bark, thick: 2.8 });
    for (const f of m.leaves) { const up = f.up.map((q) => w.p(at(q))), dn = f.down.map((q) => w.p(at(q))), rib = f.rib.map((q) => w.p(at(q))); g.poly([...up, ...[...rib].reverse()], { fill: tint(shade(leaf, 0.12)) }).poly([...dn, ...[...rib].reverse()], { fill: tint(shade(leaf, -0.16)) }).poly([...up, ...[...dn].reverse()], { stroke: tint(shade(leaf, -0.72)), width: 1 }).line(rib, { stroke: tint(shade(leaf, 0.5)), width: 1, alpha: 0.8 }); }
  } }, { layer: 3.9 });
}
/** Outlines of the vase and its stand, square to the lamps, for their shadows. */
const bodies = (s) => { const y = -s.near, v = VASE.filter((_, i) => i % 3 !== 2).map(([r, z]) => [r, y, z + FOOT]); return [[...v, ...[...v].reverse().map(([x, a, z]) => [-x, a, z])], [[-44, y, FOOT], [44, y, FOOT], [44, y, FOOT - 9], [-44, y, FOOT - 9]], [[-6, y, FOOT], [6, y, FOOT], [6, y, FLOOR], [-6, y, FLOOR]]].map((q) => q.map(([x, a, z]) => [x + carried(s), a, z])); };
/** A stage lamp: a drum hung in a fork, with a ring of colored filter at its mouth and a lever that dims it. */
function lampSolid(g, w, look, l, i, on) {
  const { d, u } = across(l), c = wavelength(NM[i]), Q = 78, z0 = l.at[2] - Q * d[2], hang = 62;
  const back = [l.at[0] - d[0] * Q, l.at[1] - d[1] * Q, z0], near = u[0] * w.eye[0] + u[1] * w.eye[1] + u[2] * w.eye[2] > 0 ? 1 : -1, arm = (m, z) => [back[0] + u[0] * m * 52, back[1] + u[1] * m * 52, back[2] + z];
  const bar = (pts, layer) => w.line(pts, { stroke: look.edge, thick: 9.4, join: "round", layer }).line(pts, { stroke: look.brass, thick: 7, join: "round", layer: layer + 0.01 });
  w.shadow([back[0], back[1], FLOOR], 74, 74, 0.6);
  w.cylinder({ at: [back[0], back[1], FLOOR], r: 48, h: 9, color: look.iron, layer: 5, rim: 0.05 }).cylinder({ at: [back[0], back[1], FLOOR + 9], r: 5, h: z0 - hang - 12 - FLOOR, color: look.brass, layer: 5.1 });
  bar([arm(-near, 0), arm(-near, -hang), arm(near, -hang)], 5.8);
  w.paint(l.at, () => lathed(g, w, { at: l.at, d, edge: look.edge, drawn: [1, 2], creases: [5, 6, 7, 8, 10], color: (b) => (b === 10 || b === 9 ? mix(c, look.edge, 0.3 * (1 - on)) : look.enamel), profile: [[0.4, -127], [9, -126], [10, -119], [30, -119], [40, -113], [46, -104], [46, -97], [46, -90], [46, -36], [43, -8], [43, 1]] }), { layer: 6 });
  bar([arm(near, -hang), arm(near, 0)], 6.2); w.sphere({ at: arm(near, 0), r: 7, color: look.iron, layer: 6.3 });
  const h = around(l, -58, 50, 0), e = knob(l, on); w.line([h, e], { stroke: look.edge, thick: 8, layer: 6.4 }).line([h, e], { stroke: look.brass, thick: 5.6, layer: 6.5 }); w.sphere({ at: e, r: 8, color: c, layer: 6.6 });
}

// ---- The light on its way from the wall to the cells at the back of the eye. u runs with the light, v across it.
const ROW = ["S", "M", "L", "M", "L", "S", "L", "M", "S", "M", "L"];
/** open 0-1: how far the wall, seen from the side by now, has drawn away from in front of the cells. */
function eyeSide(g, s, env, open) {
  const { look, tall, t, view: page } = env, on = LAMPS.map((l) => s[l.key]), P = (u, v) => (tall ? [v, u] : [u, v]), rot = tall ? Math.PI / 2 : 0, gap = tall ? 74 : 66, long = tall ? 300 : 250, foot = tall ? 30 : 36, wallAt = tall ? -262 : -236;
  const dark = [0, 1, 2].map((j) => LESS.reduce((m, c, i) => m * lerp(c[j], 1, on[i]), 1)), hex = WHITE, v = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) * dark[(i - 1) / 2]);
  const lit = "#" + v.map((q) => Math.round(clamp(q) * 255).toString(16).padStart(2, "0")).join("");
  const rim = lerp((tall ? page[3] : page[2]) + 40, wallAt, open), a = P(rim, 0), b = P(rim + 190, 0); g.flood(look.ground);
  g.with({ blend: "screen" }, () => g.poly([P(rim, -900), P(rim, 900), P(rim + 190, 900), P(rim + 190, -900)], { fill: g.linear(a, b, [[0, alpha(lit, 0.26)], [1, alpha(lit, 0)]]) }));
  ROW.forEach((kind, i) => {
    const y = (i - 5) * gap, K = KINDS.indexOf(kind), fire = LAMPS.reduce((m, _, j) => m + on[j] * POWER[j] * coneCatch(kind, NM[j]), 0);
    NM.forEach((nm, j) => { if (on[j] < 0.01) return; const o = (j - 1) * 13, c = wavelength(nm), u1 = foot + 3; g.beam([P(wallAt, y + o), P(u1, y + o * 0.42)], c, { thick: 2, alpha: 0.75 * on[j], glow: 1.4 });
      for (let q = 0; q < 4; q++) { const k = (q / 4 + t * 0.32 + hash(i * 3 + j, 6)) % 1, u = lerp(wallAt, u1, k), z = y + lerp(o, o * 0.42, k); g.circle(P(u, z), 3.4, { fill: mix(c, look.ink, 0.5), alpha: on[j] * Math.min(1, k * 8, (1 - k) * 8) }); } });
    cone(g, look, { at: P(foot, y), rot, len: long, kind, fire: clamp(fire) });
  });
  g.poly([P(rim, -1400), P(rim, 1400), P(wallAt - 1400, 1400), P(wallAt - 1400, -1400)], { fill: lit, stroke: look.edge, width: 1.4 });
}

const oneWay = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a > 0 ? p : [...p].reverse(); };
const ribbon = (L, r) => { const side = (k) => L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / l) * r * k, p[1] + ((b[0] - a[0]) / l) * r * k, p[2]]; }); return [...side(1), ...side(-1).reverse()]; };
function hull(ps) { const s = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q) => { const h = []; for (const p of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(s), ...half([...s].reverse())]; }
