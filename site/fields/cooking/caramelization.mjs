// A pan of sugar on a ring of flame, seen from above. The flame warms the rim, the heat creeps inward, and a disk warmed steadily at its rim is
// hotter by an amount that grows with the square of the distance from the middle. So one number, how far in the melting has got, sets every color.
import { clamp, dist, gauss, hash, lerp, part, polar, range, smooth, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade, wavelength } from "../../engine/color.mjs";
import { caramel, cast, flameShape, steam } from "./parts.mjs";
import { drop, ring, whiff } from "./_caramelization.mjs";

const MELT = 162, STEEP = 56, FLOOR = 205, RIM = 230, DEEP = 58; // degrees at the melting edge, degrees from middle to rim, and the pan
const heat = (r, f, stir = 0) => lerp(MELT + STEEP * (r * r - f * f), 175 + 15 * r * r, stir), // swirling the pan evens the heat out
  whereIs = (T, f) => Math.sqrt(Math.max(0, f * f + (T - MELT) / STEEP));
const put = (x, y, z, p) => [x, -y * Math.sin(p) - z * Math.cos(p)], rad = (d) => (d * Math.PI) / 180;
const wave = (a, r) => 1 + (1 - r) * (0.075 * Math.sin(3 * a + 1.2) + 0.05 * Math.sin(5 * a + 4) + 0.03 * Math.sin(11 * a)); // the heat never comes in quite evenly
const GRAINS = range(860, (i) => { const r = Math.sqrt((i + 0.5) / 860), a = i * 2.39996 + 0.3 * spread(i, 1); return { r, a, x: r * Math.cos(a) * FLOOR * 0.985, y: r * Math.sin(a) * FLOOR * 0.985, w: wave(a, r), size: 6.4 + 3.4 * hash(i, 2), rot: 1.05 * hash(i, 3), lift: 5 * hash(i, 4) }; }).sort((p, q) => q.y - p.y);
const GRIP = rad(214), M = [-14, -34], AMBER = (() => { const u = rad(203), r = whereIs(181, 0.44) * FLOOR; return put(r * Math.cos(u), r * Math.sin(u), 7, rad(76)); })(); // the angle at which the melted edge can be held, the grain the close-ups go into, and the amber they come out of

// ---- The close-up: sugar molecules, first in rows, then broken, then joined again
const R = 0.62, CLUMPS = [[-2.1, 0.4], [3.7, -1.9], [-7.7, -0.4], [8.6, 1.9], [2.2, -7.4], [1.2, 6.9], [14, -4], [-14, 3], [8.4, -8.4]];
const SPIRAL = range(63, (i) => { const u = Math.floor(i / 9) - 3, v = (i % 9) - 4; return [(u + v / 2) * R * 1.74, v * R * 1.507]; }).map((p, i) => [...p, Math.hypot(...p) * (1 + 0.3 * hash(i, 24))]).sort((p, q) => p[2] - q[2]);
const COLS = 10, ROWS = 11, RINGS = (() => {
  const all = range(COLS * ROWS, (m) => { const i = (m % COLS) - 4.5, j = Math.floor(m / COLS) - 5; return range(2, (e) => ({ m, e, n: m * 2 + e, home: [i * 3.62 + (Math.abs(j) % 2) * 1.81 + (e ? 0.9 : -0.9), j * 1.9 + (e ? 0.2 : -0.2)], lean: 1.1 * spread(m, 13), gone: hash(m * 2 + e, 14) < 0.36 })); }).flat();
  // where each ring drifts once it is free: a random place, pushed about until no two rings overlap
  for (const q of all) q.free = [q.home[0] + 1.1 * spread(q.n, 11), q.home[1] + 0.8 * spread(q.n, 12)];
  for (let k = 0; k < 40; k++) for (let a = 0; a < all.length; a++) for (let b = a + 1; b < Math.min(all.length, a + COLS * 5); b++) { const p = all[a].free, q = all[b].free, x = q[0] - p[0], y = q[1] - p[1], d = Math.hypot(x, y) || 1e-6; if (d < 1.62) { const m = (1.62 - d) / d / 2.4; p[0] -= x * m; p[1] -= y * m; q[0] += x * m; q[1] += y * m; } }
  const used = CLUMPS.map(() => 0), left = all.filter((q) => !q.gone); // every ring that stays goes to the nearest clump that still has room
  for (const q of [...left].sort((a, b) => Math.min(...CLUMPS.map((c) => dist(c, a.home))) - Math.min(...CLUMPS.map((c) => dist(c, b.home))))) { const best = range(CLUMPS.length).filter((c) => used[c] < 23).sort((a, b) => dist(CLUMPS[a], q.home) - dist(CLUMPS[b], q.home))[0] ?? 0; q.clump = best; q.slot = SPIRAL[used[best]++]; q.order = used[best]; }
  return all;
})();
const close = (w, h, c = M) => [c[0] - w / 2, c[1] - h / 2, w, h];

export default {
  ask: "Sugar is white, sweet and has no smell. How does heat alone turn it into caramel?",
  live: true, still: 1.2,
  opening: { pitch: 66, f: 0.44, pour: 0, cook: 0, tags: 0, stir: 0 },
  frame: [-240, -225, 480, 440], tall: [-240, -230, 480, 470],
  title: { set: {}, frame: [-245, -243, 490, 486], tall: [-128, -282, 370, 560], room: [0.445, -0.08, 0.985, 0.77] },
  beats: [
    { say: "White sugar goes into a dry pan, and nothing else.", at: "l", set: { pitch: 36, f: 1.04, pour: 1 }, frame: [-238, -330, 480, 480], tall: [-196, -420, 392, 610] },
    { say: "Every grain is a crystal, with its molecules packed in neat rows. A molecule of sugar is two rings joined by a bridge.", at: "bl", flood: "white", set: { pitch: 36, f: 1.04 }, frame: close(13.4, 7.2), tall: close(7.6, 9.6) },
    { say: "Somewhere past 160 °C (320 °F) the molecules come loose from their rows, and the sugar runs. The bridges are already starting to snap.", at: "bl", flood: "white", set: { pitch: 36, f: 1.04, cook: 1 }, frame: close(13.4, 7.2), tall: close(7.6, 9.6) },
    { say: "Then the rings break too. Water comes off, and small pieces fly away. Those are the smell of caramel. One smells of butter, others of nuts and toast.", at: "br", flood: "clear", set: { pitch: 36, f: 1.04, cook: 2 }, frame: close(13.4, 7.2), tall: close(7.6, 9.6) },
    { say: "What stays in the pan joins up into bigger and bigger clumps. They soak up blue light and let the rest through, so the caramel turns amber, then brown.", at: "bl", flood: "yolk", set: { pitch: 76, f: 0.44, cook: 3 }, frame: close(15, 8, AMBER), tall: close(8.6, 10.6, AMBER) },
    { say: "The rim is the hottest, so it is the furthest along. The hotter the sugar, the less of it is still sweet, and the darker and more bitter the caramel.", at: "l", set: { pitch: 76, f: 0.44, cook: 3, tags: 1 }, frame: [-232, -48, 232, 196], tall: [-232, -70, 200, 332] },
    { say: "Nothing was added. Heat broke one kind of molecule, and the pieces made thousands of others.", size: "l", at: "l", set: { pitch: 36, f: 0, cook: 3, stir: 1 }, frame: [-238, -330, 480, 480], tall: [-196, -376, 392, 540] },
  ],
  play: { say: "Drag the melted edge inward. Try to melt the last of the sugar without burning the rim. Then swirl the pan, as cooks do, and try again.", at: "l", set: { pitch: 60, f: 0.66, tags: 1, stir: 0 }, frame: [-242, -240, 484, 450], tall: [-238, -296, 372, 560] },
  handles: [{ key: "f", min: 0, max: 0.985, label: "The edge of the melted sugar, from the middle of the pan to the rim", from: 8, keeps: true, value: (s) => `The rim is at ${Math.round(heat(1, s.f, s.stir))} degrees Celsius${heat(1, s.f, s.stir) > 206 ? " and burning" : ""}. ${s.f < 0.02 ? "All of the sugar has melted" : `${Math.round(100 * Math.min(1, s.f) ** 2)} percent of the sugar is still white`}`, at: (s) => { const p = rad(s.pitch), r = s.f * wave(GRIP, s.f) * FLOOR; return put(r * Math.cos(GRIP), r * Math.sin(GRIP), 7, p); } }],
  buttons: [{ name: "still", label: "Hold it still", says: "The pan is still. The caramel is darkest at the rim, where the flame is", from: 8, lasts: 1.4, set: { stir: 0 } }, { name: "swirl", label: "Swirl the pan", says: "The pan is swirling. The caramel is the same amber all over, and the rim no longer burns", from: 8, lasts: 1.4, set: { stir: 1 } }],
  thumb: 0, strip: [1, 2, 5, 7],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, wide = Math.min(env.view[2] - env.view[0], 1.75 * (env.view[3] - env.view[1])), tiny = 1 - smooth(part(wide, 17, 30));
    if (tiny < 0.995) pan(g, look, s, t);
    if (tiny > 0.005) g.with({ alpha: tiny }, () => molecules(g, look, s.cook, t, env));
  },
  notes: {
    answer: "White sugar is one kind of molecule, two rings joined by a bridge. Past about 160 °C (320 °F) the bridges start to break, and then the rings. Water leaves, small pieces fly off as the smell of butter, nuts and toast, and larger pieces join into brown clumps. This is caramelization, and it needs only sugar and heat.",
    meet: [
      ["Crème brûlée", "A torch melts and browns a thin layer of sugar in about a minute, so fast that the custard under it stays cold."],
      ["Honey cake", "The sugars in honey brown at a lower heat than white sugar does. They also react quickly with the protein in flour and egg, which is the Maillard reaction. So a cake made with honey browns early."],
      ["Cola", "The brown in most colas is caramel color: sugar cooked until it is dark, with a little ammonia and sulfite to help. A cola without it can be as clear as water."],
      ["Stopping in time", "Caramel goes on cooking off the flame, because the pan is still hot. To stop it, cooks add warm cream, a little at a time. It boils up hard and spits, so they use a deep pan and wear oven mitts."],
    ],
    number: ["4,000", "At least this many different substances turned up when chemists took caramel apart. White sugar is only one."],
    wrong: ["All browned food is caramelized.", "Toast and steak turn brown when sugar reacts with protein. That is the Maillard reaction, a different change with different flavors. Caramel needs sugar and heat, and nothing else."],
    about: { name: "Caramelization", wiki: "https://en.wikipedia.org/wiki/Caramelization" }, see: ["cooking/maillard-reaction", "chemistry/melting"],
  },
};

const loop = (r, z, p, n = 96, k = () => 1) => range(n, (i) => { const a = (i / n) * TAU, q = r * k(a); return put(q * Math.cos(a), q * Math.sin(a), z, p); });
function pan(g, look, s, t) {
  const p = rad(s.pitch), sin = Math.sin(p), f = s.f, stir = s.stir, hot = heat(1, f, stir), melted = clamp((1 - f) / 0.06);
  const base = loop(212, 0, p), rim = loop(RIM, DEEP, p), lip = loop(RIM - 8, DEEP, p), dir = rad(-27), side = [-Math.sin(dir), Math.cos(dir)];
  const arm = (r, w, z) => put(r * Math.cos(dir) + side[0] * w, r * Math.sin(dir) + side[1] * w, z, p), handle = [...range(16, (i) => arm(lerp(222, 590, i / 15), lerp(15, 19, i / 15) + 5 * Math.sin((i / 15) * Math.PI) * -1, lerp(46, 92, smooth(i / 15)))), ...range(16, (i) => arm(lerp(590, 222, i / 15), -lerp(19, 15, i / 15) + 5 * Math.sin((i / 15) * Math.PI), lerp(92, 46, smooth(i / 15))))];
  const hull = [...range(49, (i) => { const a = Math.PI + (i / 48) * Math.PI; return put(212 * Math.cos(a), 212 * Math.sin(a), 0, p); }), ...range(49, (i) => { const a = (i / 48) * Math.PI; return put(RIM * Math.cos(a), RIM * Math.sin(a), DEEP, p); })];
  // the stove: iron bars, then a ring of gas flames licking out from under the pan
  cast(g, look, [hull, handle], { by: [26, 40] });
  for (const a of [35, 145, 215, 325]) { const u = rad(a), w = [-Math.sin(u) * 8, Math.cos(u) * 8], at = (r, e, z) => put(r * Math.cos(u) + e * w[0], r * Math.sin(u) + e * w[1], z, p), top = [at(120, 1, -3), at(266, 1, -3), at(266, -1, -3), at(120, -1, -3)]; g.poly([at(266, 1, -3), at(266, -1, -3), at(266, -1, -34), at(266, 1, -34)], { fill: shade(look.iron, -0.35), stroke: look.edge, width: 1.2 }).poly(top, { fill: shade(look.iron, 0.16), stroke: look.edge, width: 1.2 }); }
  const lit = hot > 100 ? 1 : 0;
  if (lit) for (let i = 0; i < 40; i++) { const a = ((i + 0.5) / 40) * TAU, k = 0.9 + 0.14 * Math.sin(t * 9 + i * 2.3) * Math.sin(t * 5.7 + i), foot = put(196 * Math.cos(a), 196 * Math.sin(a), -12, p), tip = put((196 + 50 * k) * Math.cos(a), (196 + 50 * k) * Math.sin(a), 2, p), h = dist(foot, tip), rot = Math.atan2(tip[0] - foot[0], foot[1] - tip[1]), o = g.env.view; if (foot[0] < o[0] - 70 || foot[0] > o[2] + 70 || foot[1] < o[1] - 70 || foot[1] > o[3] + 70) continue; g.with({ at: foot, rot }, () => { g.poly(flameShape([0, 0], h, 19), { fill: g.linear([0, 0], [0, -h], [[0, look.flame], [0.7, mix(look.flame, look.water, 0.5)], [1, mix(look.water, look.white, 0.4)]]), stroke: look.flame, width: 0.9 }).poly(flameShape([0, 0], h * 0.5, 9), { fill: mix(look.water, look.white, 0.75) }); }); }
  // the pan
  g.poly(handle, { fill: g.linear(arm(300, 18, 60), arm(300, -18, 60), [[0, shade(look.iron, 0.4)], [0.45, look.iron], [1, shade(look.iron, -0.35)]]), stroke: look.edge, width: 1.5 });
  g.poly(hull, { fill: g.linear([-RIM, 0], [RIM, 0], [[0, shade(look.copper, 0.02)], [0.24, shade(look.copper, 0.3)], [0.5, look.copper], [0.85, shade(look.copper, -0.32)], [1, shade(look.copper, -0.24)]]), stroke: look.edge, width: 1.6 });
  g.poly(rim, { fill: mix(look.copper, look.white, 0.36), stroke: look.edge, width: 1.3 });
  g.poly(lip, { fill: g.linear([0, lip[24][1]], [0, lip[24][1] + 70], [[0, mix(look.copper, look.white, 0.12)], [1, shade(look.copper, -0.22)]]), stroke: look.edge, width: 1.1 });
  g.with({ clip: lip }, () => {
    const floor = loop(FLOOR + 6, 6, p); g.poly(floor, { fill: shade(look.copper, 0.1), stroke: look.edge, width: 1.1 });
    // the melted sugar, hottest at the rim: many thin bands, each at its own temperature
    if (melted > 0) {
      const v = g.env.view, far = [0, 0.5, 1].flatMap((a) => [0, 0.5, 1].map((b) => Math.hypot(lerp(v[0], v[2], a), (lerp(v[1], v[3], b) + 7 * Math.cos(p)) / sin) / FLOOR)), near = (Math.hypot(clamp(0, v[0], v[2]), (clamp(0, v[1], v[3]) + 0) / sin) / FLOOR) * 0.92 - 0.06; // only the bands in sight, so they stay fine up close
      const N = 56, r0 = Math.min(1.03, Math.max(...far) * 1.08 + 0.03), r1 = Math.max(0, f - 0.02, near); for (let i = 0; i < N; i++) { const r = lerp(r0, r1, i / N); g.poly(loop(r * FLOOR, 7, p, 84, (a) => wave(a, Math.min(1, r))), { fill: caramel(look, heat(r, f, stir)) }); }
      if (stir > 0.01) for (let k = 0; k < 9; k++) g.line(range(40, (i) => { const r = lerp(0.1 + 0.25 * hash(k, 61), 0.72 + 0.2 * hash(k, 62), i / 39), a = k * (TAU / 9) + 0.3 * spread(k, 63) + 3 * r + t * 0.12; return put(r * FLOOR * Math.cos(a), r * FLOOR * Math.sin(a), 7, p); }), { stroke: k % 3 ? look.butter : look.crust, thick: k % 3 ? 1.6 + 1.6 * hash(k, 64) : 2.4, alpha: (k % 3 ? 0.34 : 0.2) * stir, cap: "round" }); // the marks of the swirl
      const ring = loop(1.03 * FLOOR, 7, p); g.line(ring.slice(0, 50), { stroke: look.edge, width: 1.2, alpha: melted }).line([...ring.slice(49), ring[0]], { stroke: look.edge, width: 1.2, alpha: melted * smooth(part(s.pitch, 46, 62)) }); // from low down the near wall hides its near edge
      const arc = (r, a, b, w) => g.line(range(25, (i) => { const u = rad(lerp(a, b, i / 24)); return put(r * FLOOR * Math.cos(u), r * FLOOR * Math.sin(u), 7, p); }), { stroke: look.white, thick: w * (0.4 + 0.6 * sin), alpha: 0.42 * melted * smooth(part(r - f, 0, 0.12)), cap: "round" });
      arc(0.95, 108, 168, 5); arc(0.95, 98, 102, 5); arc(0.9, 122, 150, 2.4); arc(0.955, 300, 326, 2.4);
      for (let i = 0; i < 74; i++) { const a = TAU * hash(i, 31), r = Math.sqrt(hash(i, 32)) * 0.97, T = heat(r, f, stir), u = (t * (0.35 + 0.35 * hash(i, 33)) + hash(i, 34)) % 1, k = smooth(part(T, 163, 176)) * Math.sin(Math.PI * Math.min(1, u * 1.25)) ** 0.6 * (u < 0.8 ? 1 : 0); if (k < 0.03 || r < f) continue; const c = put(r * FLOOR * Math.cos(a), r * FLOOR * Math.sin(a), 7, p), q = (2 + 4.4 * hash(i, 35) ** 2) * k, col = caramel(look, T); g.ellipse(c, q, q * lerp(0.75, 1, sin), { fill: mix(col, look.white, 0.2), stroke: shade(col, -0.4), width: 0.9 }).ellipse([c[0] - q * 0.32, c[1] - q * 0.3], q * 0.26, q * 0.2, { fill: look.white, alpha: 0.9 }); }
    }
    if (s.tags > 0.01) for (const T of [170, 180, 190, 200, 210]) {
      const r = whereIs(T, f), k = smooth(part(s.tags, 0.4, 1)) * (1 - smooth(part(stir, 0, 0.5))) * (1 - smooth(part(r, 0.955, 0.985))); if (k < 0.01) continue; const col = T < 185 ? look.edge : look.white, pts = range(40, (i) => { const u = rad(lerp(168, 262, i / 39)), q = r * FLOOR * wave(u, r); return put(q * Math.cos(u), q * Math.sin(u), 7, p); });
      g.line(pts, { stroke: col, width: 1, alpha: 0.55 * k, dash: [2, 5] }); const u = rad(214), q = r * FLOOR * wave(u, r) + 7.5; g.type(`${T} °C`, put(q * Math.cos(u), q * Math.sin(u), 7, p), 9.6, { fill: col, anchor: "middle", base: "middle", weight: 600, rot: Math.PI / 2 - u + Math.PI, alpha: k });
    }
    // the sugar that has not melted yet: a low heap of grains
    if (f > 0.004) {
      const F = Math.min(1, f), heap = (r) => 7 + 30 * Math.min(1, F * 1.1) * (1 - (r / Math.max(F, 0.05)) ** 2);
      if (f < 1) g.poly(loop(f * FLOOR * 1.012, 7, p, 84, (a) => wave(a, f)).map(([x, y]) => [x + 3, y + 4]), { fill: look.crust, alpha: 0.3 * melted });
      g.poly(loop(f * FLOOR * 0.985, 8, p, 84, (a) => wave(a, F)), { fill: g.radial([-90 * F, -80 * F * sin - 14], 330 * F + 20, [[0, mix(look.white, look.dough, 0.45)], [0.5, mix(look.white, look.dough, 0.8)], [1, mix(look.dough, look.shell, lerp(0.3, 0.1, part(f, 0.5, 0.95)))]]) });
      const plump = lerp(1.3, 1, part(f, 0.4, 0.95)), face = [[210, 270, 330], [330, 30, 90], [90, 150, 210]], tone = [shade(look.white, 0.4), mix(look.white, look.dough, 0.42), mix(look.white, look.shell, 0.34)], fine = 1 - smooth(part(g.px, 0.3, 0.6)), v0 = g.env.view;
      for (const q of GRAINS) {
        const k = smooth(part(f * lerp(1, q.w, clamp((1 - f) * 6)) - q.r, 0.002, 0.05)); if (k < 0.04) continue;
        const c = put(q.x, q.y, heap(q.r) * k + q.lift * k, p), z = q.size * plump * (0.35 + 0.65 * k); if (c[0] < v0[0] - 12 || c[0] > v0[2] + 12 || c[1] < v0[1] - 12 || c[1] > v0[3] + 12) continue; const v = (d) => polar(z, rad(d) + q.rot, c);
        g.poly([210, 270, 330, 30, 90, 150].map(v), { fill: tone[0], ...(fine > 0.02 ? { stroke: mix(tone[2], look.shell, fine), width: 1.2 } : {}) }); for (const i of [1, 2]) g.poly([c, ...face[i].map(v)], { fill: tone[i] });
      }
    }
  });
  g.poly(lip, { stroke: look.edge, width: 1.1 }).line(range(40, (i) => { const u = rad(lerp(98, 176, i / 39)); return put((RIM - 4) * Math.cos(u), (RIM - 4) * Math.sin(u), DEEP, p); }), { stroke: look.white, thick: 2.6, alpha: 0.75, cap: "round" });
  for (const w of [-9, 9]) { const c = arm(236, w, 47); g.ellipse(c, 4.4, 4, { fill: look.butter, stroke: look.edge, width: 1 }); }
  // sugar falling in from above
  if (s.pour > 0.01) for (let i = 0; i < 130; i++) { const u = (t * 0.55 + hash(i, 41)) % 1, fall = u * u, y = lerp(-760, put(0, 0, 40, p)[1], fall), w = 9 + 9 * fall, c = [w * gauss(i, 42), y - lerp(900, 0, smooth(s.pour)) * (1 - fall)], z = 5.4 * hash(i, 43) ** 0.4, r = i * 1.3 + t * 3 * spread(i, 44), o = g.env.view; if (c[0] < o[0] - 9 || c[0] > o[2] + 9 || c[1] < o[1] - 9 || c[1] > o[3] + 9) continue; [[210, 270, 330], [330, 30, 90], [90, 150, 210]].forEach((d, k) => g.poly([c, ...d.map((e) => polar(z, rad(e) + r, c))], { fill: [shade(look.white, 0.4), mix(look.white, look.dough, 0.42), mix(look.white, look.shell, 0.34)][k], stroke: shade(look.shell, -0.1), width: 0.6 })); }
  if (stir > 0.02) steam(g, look, { at: put(0, 40, 20, p), w: 330, h: 300, n: 5, t, alpha: stir * 0.8 });
  const smoke = smooth(part(hot, 208, 217)); if (smoke > 0.02) steam(g, look, { at: put(0, 60, 20, p), w: 380, h: 330, n: 6, t, alpha: smoke * 0.55, color: mix(look.iron, look.ground, 0.35) });
}

function molecules(g, look, cook, t, env) {
  const page = ramp([look.white, look.white, look.clear, look.yolk], cook / 3), v = env.view, M = [(v[0] + v[2]) / 2, (v[1] + v[3]) / 2 - (env.tall ? 0.1 : 0.055) * (v[3] - v[1])]; g.flood(page);
  g.with({ at: M }, () => {
    const loose = smooth(part(cook, 0, 0.8)), shake = 0.03 + 0.1 * Math.min(1, cook), spots = RINGS.map((q) => {
      const { m, e, n } = q, lean = q.lean * loose, mid = [(RINGS[m * 2].home[0] + RINGS[m * 2 + 1].home[0]) / 2, (RINGS[m * 2].home[1] + RINGS[m * 2 + 1].home[1]) / 2], c = Math.cos(lean), i = Math.sin(lean), d = [q.home[0] - mid[0], q.home[1] - mid[1]], snap = smooth(part(cook, 0.4 + 0.35 * hash(m, 15), 0.62 + 0.38 * hash(m, 15)));
      const a = [mid[0] + d[0] * c - d[1] * i, mid[1] + d[0] * i + d[1] * c];
      const pair = [0, 1].map((k) => (RINGS[m * 2].free[k] + RINGS[m * 2 + 1].free[k]) / 2 - mid[k]);
      let at = [lerp(a[0] + pair[0] * loose, q.free[0], snap) + shake * Math.sin(t * (4 + 3 * hash(n, 16)) + n), lerp(a[1] + pair[1] * loose, q.free[1], snap) + shake * Math.cos(t * (5 + 2 * hash(n, 17)) + n * 1.7)], rot = (e ? 0.3 : 0) + lean + 1.6 * snap * spread(n, 18), color = e ? mix(look.shell, look.white, 0.22) : look.butter, open = 0, keep = 1, brown = 0;
      if (q.gone) { open = smooth(part(cook, 1.15 + 0.5 * hash(n, 19), 1.5 + 0.5 * hash(n, 19))); const fly = part(cook, 1.75 + 0.45 * hash(n, 20), 2.35 + 0.45 * hash(n, 20)); at = [at[0] + 1.6 * spread(n, 21) * fly, at[1] - 15 * fly ** 1.5]; rot += 2.4 * fly * spread(n, 22); keep = 1 - 0.45 * open; }
      else { const k = smooth(part(cook, 2.02 + 0.03 * q.order, 2.42 + 0.03 * q.order)), C = CLUMPS[q.clump], turn = 0.06 * Math.sin(t * 0.5 + q.clump * 2) + q.clump, cs = Math.cos(turn), sn = Math.sin(turn), to = [C[0] + q.slot[0] * cs - q.slot[1] * sn, C[1] + q.slot[0] * sn + q.slot[1] * cs + 0.06 * Math.sin(t * 0.7 + q.clump)]; at = [lerp(at[0], to[0], k), lerp(at[1], to[1], k) - 0.5 * Math.sin(Math.PI * k)]; rot = lerp(rot, turn + Math.PI / 6 + (Math.floor(hash(n, 25) * 6) * TAU) / 6, k); brown = smooth(part(k, 0.35, 1)); color = mix(color, mix(look.crust, look.edge, 0.25 * hash(n, 23)), brown); }
      return { ...q, at, rot, color, open, keep, snap, brown };
    });
    const seen = ([x, y]) => x + M[0] > v[0] - 2 && x + M[0] < v[2] + 2 && y + M[1] > v[1] - 2 && y + M[1] < v[3] + 2;
    // the layer behind lies the other way round, as every second layer does in a real sugar crystal
    const dim = (c, k) => mix(c, page, k), far = { ...look, edge: dim(look.edge, 0.66), white: dim(look.white, 0.5), copper: dim(look.copper, 0.6), butter: dim(look.butter, 0.5) }, turned = ([x, y]) => [0.905 - x, 0.95 - y];
    layer(far, spots.map((q) => ({ ...q, at: turned(q.at), rot: q.rot + Math.PI, color: dim(q.color, 0.62) })));
    if (cook > 2.4) rays(g, look, part(cook, 2.45, 2.98));
    for (const q of spots) if (q.open < 0.98 && seen(q.at)) g.poly(range(q.e ? 5 : 6, (i) => polar(R * 1.17, q.rot + (i / (q.e ? 5 : 6)) * TAU, [q.at[0] + 0.1, q.at[1] + 0.13])), { fill: look.crust, alpha: 0.2 * (1 - q.open), join: "round" });
    for (const q of spots) if (q.open < 0.98 && q.brown < 1 && seen(q.at)) g.poly(range(q.e ? 5 : 6, (i) => polar(R, q.rot + (i / (q.e ? 5 : 6)) * TAU, q.at)), { fill: page, alpha: 0.85 * (1 - q.open) * (1 - q.brown) }); // clear inside, so each ring stands off what lies behind it
    layer(look, spots);
    // the bridges, one oxygen each. They snap and stay with the ring of five
    function layer(look, spots) {
    for (let m = 0; m < COLS * ROWS; m++) { const a = spots[m * 2], b = spots[m * 2 + 1], w = 1 - smooth(part(cook, 1.05, 1.5)); if (w <= 0.01 || !seen(a.at)) continue; const u = [a.at[0] - b.at[0], a.at[1] - b.at[1]], L = Math.hypot(...u) || 1, d = [u[0] / L, u[1] / L], from = [b.at[0] + d[0] * R, b.at[1] + d[1] * R], mid = lerp(0.5, (R + 0.26) / L, b.snap), O = [b.at[0] + u[0] * mid, b.at[1] + u[1] * mid], end = [a.at[0] - d[0] * R, a.at[1] - d[1] * R], stub = [lerp(end[0], O[0], 1 - b.snap), lerp(end[1], O[1], 1 - b.snap)]; for (const pen of [{ stroke: look.edge, thick: 0.2 + 2.6 * g.px }, { stroke: look.copper, thick: 0.2 }]) { g.line([from, O], { ...pen, cap: "butt", alpha: w }); if (b.snap < 0.99) g.line([end, stub], { ...pen, cap: "butt", alpha: w }); } g.circle(O, 0.2, { fill: g.radial(O, 0.2, [[0, mix(look.copper, look.white, 0.7)], [0.6, look.copper], [1, shade(look.copper, -0.3)]], [O[0] - 0.07, O[1] - 0.08]), stroke: look.edge, width: 1.3, alpha: w }); }
    for (const q of spots) if (seen(q.at)) ring(g, look, { at: q.at, r: R, n: q.e && q.brown < 0.5 ? 5 : q.e ? 5 : 6, rot: q.rot, color: q.color, open: q.open, keep: q.keep, fill: 0.7 });
    }
    // water and small pieces on their way out
    const off = smooth(part(cook, 1.2, 1.9)) * (1 - 0.55 * smooth(part(cook, 2.3, 3)));
    if (off > 0.01) for (let i = 0; i < 30; i++) { const u = (t * 0.075 * (0.7 + 0.6 * hash(i, 51)) + hash(i, 52)) % 1, p = [9 * spread(i, 53) + 0.45 * Math.sin(u * 8 + i), lerp(8, -8, u)], k = smooth(part(off, 0.8 * hash(i, 54), 0.8 * hash(i, 54) + 0.2)); if (!seen(p) || k < 0.05) continue; const a = part(k, 0.05, 0.4), z = 0.4 + 0.6 * k; if (i % 2) drop(g, look, p, 0.21 * z, i + t * 0.4, a); else whiff(g, look, p, 0.34 * z, i / 2, i * 1.7 + t * 0.4 * spread(i, 55), a); }
  });
}
/** Light from the upper left, drawn as three stripes. The brown clump it meets keeps the blue one. u: how far it has come in */
function rays(g, look, u) {
  if (u <= 0) return; const d = [0.72, 0.694], n = [d[1], -d[0]], go = (c, k, e) => [c[0] + d[0] * k + n[0] * e, c[1] + d[1] * k + n[1] * e], W = 0.25;
  CLUMPS.slice(0, 2).forEach((c, i) => {
    const head = lerp(-13, 15, smooth(part(u, 0.1 * i, 0.9 + 0.1 * i)));
    [460, 574, 655].map((nm) => shade(wavelength(nm), -0.14)).forEach((col, k) => { const e = (k - 1) * W, end = k ? head : Math.min(head, 0.5); if (end <= -13) return; g.poly([go(c, -13, e - W / 2), go(c, -13, e + W / 2), go(c, end, e + W / 2), go(c, end, e - W / 2)], { fill: k || head < 0.4 ? col : g.linear(go(c, -0.9, e), go(c, 0.5, e), [[0, col], [1, alpha(col, 0)]]) }); });
  });
}
