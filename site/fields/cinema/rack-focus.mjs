// One picture seen through a 50 mm lens at f/1.2. s.ring is how far the focus ring is turned, in degrees. The sharp distance, every blur and the travel of the glass follow from it.
// The picture is in twentieths of a millimeter on the film, with 0,0 on the line through the lens. A thing 1 m high at d meters is 1000 / d high.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, rad, range, smooth, through, unlerp } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { GROUND, SET, lens, person } from "./parts.mjs";
import { man, soft, woman } from "./_rack-focus.mjs";

const F = 50, OPEN = F / 1.2, PER = 54.6;                       // focal length and opening in mm, degrees of ring for each mm of travel
const HIM = 1.1, SIGN = 1.8, HER = 4, FAR = 1e6;                // how far away things are, in meters
const travel = (d) => (F * F) / (d * 1000 - F), ringAt = (d) => travel(d) * PER, sharpAt = (ring) => (F + (F * F) / Math.max(ring / PER, 1e-6)) / 1000;
/** The disc that a point at d makes on the film, in picture units: 20 to a millimeter. */
const disc = (d, ring) => { const e = ring / PER; return 20 * Math.abs(OPEN * ((F + e) / F - (F + e) / (d * 1000)) - OPEN) ; };
const M = 105, AT = [-118, 416], AXIS = 1.6 * M, BACK = -124, view = (g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: -36, pitch: 15, at: AT });
const lever = (ring) => rad(18 + ring * 0.95), onRing = (phi, r, x) => [BACK + x, -r * Math.sin(phi), AXIS + r * Math.cos(phi)];
const him = ringAt(HIM), her = ringAt(HER), raysAt = (env, low) => [-330, env.tall ? 900 + 370 * low : 818]; // on a phone the light waits right below the model and sinks with the camera

export default {
  ask: "How can a film turn your eyes from one face to another when nothing in the picture moves?",
  opening: { ring: him, matte: 0, low: 0 },
  frame: [-236, -146, 472, 296], tall: [-168, -190, 300, 430], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1],
  title: { set: {}, flood: "edge", at: "bl" },
  beats: [
    { say: "The man melts, and a red blur turns into a woman.", size: "l", set: { ring: her }, flood: "edge", at: "bl", frame: [-206, -146, 472, 296], tall: [-150, -190, 300, 430], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Step to the side. The lens is sharp at one distance only, and the sheet of light marks it. She stands in the sheet.", set: { ring: her, matte: 1 }, at: "l", frame: [-300, -164, 610, 690], tall: [-296, -276, 604, 806], room: [0.32, 0.07, 0.99, 0.98] },
    { say: "Turn the ring and the sheet slides to him. Two marks on white tape, made before the camera rolls, say how far to turn for each face.", set: { ring: him, matte: 1 }, at: "l", frame: [-314, 196, 318, 216], tall: [-258, 216, 200, 300], room: [0.31, 0, 1, 1] },
    { say: "Light from a point on his face fans out, and the glass bends it back to a point on the film. Her light meets too early, so on the film it is a disc.", set: { ring: him, matte: 1, low: 1 }, at: "bl", frame: [-384, 660, 880, 300], tall: [-396, 1054, 700, 420], room: [0.02, 0.08, 0.98, 0.78] },
    { say: "The ring moves the glass closer to the film. Now her light meets on it and his is a disc. A face made of discs is a blur.", set: { ring: her, matte: 1, low: 1 }, at: "bl", frame: [-394, 658, 430, 288], tall: [-396, 1112, 500, 370], room: [0.02, 0.07, 0.98, 0.86] },
    { say: "A blur gives your eyes nothing to read, so they go where the detail is. Move the detail, and you move the eyes.", set: { ring: her }, flood: "edge", at: "bl", frame: [36, -66, 176, 158], tall: [20, -84, 140, 230], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  ],
  play: { say: "All this time a sign has stood between them, too blurred to read. Turn the ring by its red lever until you can read it.", set: { ring: 112, matte: 1 }, at: "r", frame: [-300, -164, 610, 690], tall: [-296, -276, 604, 806], room: [0.01, 0.07, 0.68, 0.98] },
  handles: [{ key: "ring", min: 0, max: 150, label: "Turn of the focus ring, in degrees", from: 7, value: (s) => { const d = sharpAt(s.ring), who = [[HIM, "the man"], [SIGN, "the sign"], [HER, "the woman"]].find(([m]) => disc(m, s.ring) < 3); return `sharp ${d > 60 ? "far away" : `at ${d.toFixed(1)} meters`}${who ? `, on ${who[1]}` : ""}`; }, at: (s) => view().p(onRing(lever(s.ring), 86, 57)) }],
  draw(g, s, env) {
    const { look } = env, open = 1 - smooth(clamp(s.matte * (env.tall ? 2.4 : 1))), v = env.view, F0 = env.tall ? [-282, -262, 282, 152.5] : [-210, -152.5, 210, 152.5], q = F0.map((x, i) => lerp(x, v[i], open)), box = [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]];
    if (s.matte > 0.01) { if (v[3] > 540 && (s.low > 0.001 || !env.tall)) rays(g, look, s.ring, env, s.low); if (v[1] < 640) model(g, look, s.ring, env); }
    if (v[1] > q[3] || v[3] < q[1]) return;
    if (open < 0.99) g.poly([[q[0] - 7, q[1] - 7], [q[2] + 7, q[1] - 7], [q[2] + 7, q[3] + 7], [q[0] - 7, q[3] + 7]], { fill: look.edge, stroke: look.brass, width: 1.4 });
    g.with({ clip: box }, () => picture(g, look, s.ring, env, q));
  },
  notes: {
    answer: "A lens is sharp at one distance only. The focus puller turns a ring that moves the glass, and the sharp distance slides from one face to the other. The first face blurs, the second gains detail, and your eyes follow the detail. This is a rack focus, and nothing in the scene has to move.",
    meet: [
      ["The Graduate", "Elaine stands in her bedroom doorway with her mother behind her. The focus shifts from one face to the other, and the audience watches Elaine work out the secret."],
      ["The focus puller", "On a film set the first assistant camera has one main job: keeping the right thing sharp. Many measure the distances with a tape before the shot."],
      ["Your own eyes", "Hold up a finger and look past it at the wall. The finger goes soft. Look back at the finger and the wall does. A ring of muscle around the lens in each eye tightens, and the lens springs into a rounder shape."],
      ["Phone video", "The lens in a phone is so small that nearly everything is sharp at once. Its cinematic mode blurs the background with software."],
    ],
    number: ["1.7 mm", "How far a 50 mm lens has to move to take the focus from a face 1.1 meters away to one at 4 meters."],
    wrong: ["The camera zooms in on the second person.", "The view hardly changes. What changes is the sharp distance. A zoom makes everything in the picture larger."],
    about: { name: "Focus puller", wiki: "https://en.wikipedia.org/wiki/Focus_puller" }, see: ["optics/focus", "optics/depth-of-field", "optics/eye", "cinema/dolly-zoom"],
  },
};

// ---- What the camera sees, back to front, each layer spread by the disc of its own distance
const LIGHTS = range(54, (i) => { const x = lerp(-520, 520, (i + 0.8 * hash(i, 31)) / 54), hill = hash(i, 32); return { at: [x, lerp(16, -64, hill * hill) - 10 * Math.sin(x / 60)], c: i % 9 === 4 ? "film" : i % 5 === 2 ? "plaster" : i % 7 === 3 ? "sea" : "light", r: 1 + 1.2 * hash(i, 33), d: FAR }; });
const POSTS = [7, 10, 15, 24, 44].flatMap((d) => [-1, 1].map((k) => ({ at: [k * 2300 / d + (k < 0 ? 0 : 26), -1850 / d], c: "light", r: 170 / d, d })));
function picture(g, look, ring, env, [x0, y0, x1, y1]) {
  const at = env.tall ? { him: -120, sign: 16, her: 88 } : { him: -128, sign: 24, her: 134 }, W = x1 - x0, far = disc(FAR, ring), color = { light: look.light, film: shade(look.film, 0.25), plaster: look.plaster, sea: mix(look.night, look.plaster, 0.45) };
  g.rect(x0, y0, W, y1 - y0, { fill: look.night });
  soft(g, far, () => {
    g.rect(x0 - 60, y0 - 60, W + 120, 60 - y0 + 30, { fill: g.linear([0, -210], [0, 24], [[0, shade(look.night, -0.66)], [0.5, shade(look.night, -0.3)], [0.86, mix(look.night, look.film, 0.28)], [1, mix(look.night, look.film, 0.6)]]) });
    const hill = range(41, (i) => { const x = lerp(-620, 620, i / 40); return [x, -26 - 20 * Math.sin(x / 90 + 1) - 12 * Math.sin(x / 37)]; }); g.poly([...hill, [620, 40], [-620, 40]], { fill: mix(look.night, look.velvet, 0.5) });
    g.poly(range(30, (i) => { const x = -540 + i * 37, w = 24 + 14 * hash(i, 3), h = 16 + 22 * hash(i, 4); return [[x, 40], [x, 14 - h], [x + w / 2, 2 - h - 9 * hash(i, 5)], [x + w, 14 - h], [x + w, 40]]; }), { fill: mix(look.night, look.edge, 0.66) });
    g.rect(x0 - 60, 22, W + 120, Math.max(60, y1 + 40), { fill: g.linear([0, 22], [0, 190], [[0, mix(look.night, look.edge, 0.45)], [0.25, mix(look.night, look.edge, 0.7)], [1, mix(look.night, look.edge, 0.86)]]) });
    for (const p of POSTS) if (p.d > 12) post(g, look, p);
  }, [x0, y0, x1, y1]);
  // posts, and points of light with their streaks on the wet platform
  soft(g, disc(8.4, ring), () => { for (const p of POSTS) if (p.d < 12) post(g, look, p); }, [x0, y0, x1, Math.min(y1, 240)]);
  for (const p of [...LIGHTS, ...POSTS]) {
    const R = disc(p.d, ring) / 2 + p.r, c = color[p.c], a = lerp(1, 0.4, clamp((R - p.r) / 17)); if (p.at[0] < x0 - R || p.at[0] > x1 + R) continue;
    if (hash(p.at[0], 4) > 0.4) g.ellipse([p.at[0], 52 - p.at[1] * 0.75], R * 0.8, R * 1.9 + 7, { fill: c, alpha: 0.12 * a, blend: "screen" });
    g.glow(p.at, R * 2.6 + 5, c, 0.2).circle(p.at, R, { fill: c, alpha: a, blend: "screen" }).circle(p.at, Math.max(0.1, R - g.px * 0.6), { stroke: c, width: 1.2, alpha: 0.5 * clamp((R - p.r) / 6), blend: "screen" });
  }
  soft(g, disc(HER, ring), () => woman(g, look, { at: [at.her, 26], size: 60 }), [at.her - 120, Math.max(y0, -110), at.her + 150, y1]);
  soft(g, disc(SIGN, ring), () => sign(g, look, [at.sign, 90]), [at.sign - 56, 56, at.sign + 56, y1]);
  if (x0 < at.him + 150 || y1 > 150) soft(g, disc(HIM, ring), () => man(g, look, { at: [at.him, -14], size: 218 }), [Math.max(x0, at.him - 280), y0, Math.min(x1, at.him + 280), y1]);
}
const post = (g, look, p) => g.line([[p.at[0], p.at[1]], [p.at[0], 1500 / p.d]], { stroke: shade(look.iron, -0.62), thick: 80 / p.d });
function sign(g, look, at) {
  g.with({ at }, () => {
    g.line([[0, 20], [0, 400]], { stroke: look.edge, thick: 11, cap: "butt" }).line([[0, 20], [0, 400]], { stroke: shade(look.iron, -0.3), thick: 8.5, cap: "butt" });
    g.rect(-49, -27, 98, 54, { r: 5, fill: g.linear([-49, -27], [49, 27], [[0, shade(look.plaster, 0.12)], [1, shade(look.plaster, -0.22)]]), stroke: look.edge, width: 1.2 }).rect(-45, -23, 90, 46, { r: 3, stroke: shade(look.night, -0.2), width: 1.3 });
    const o = { weight: 700, fill: shade(look.night, -0.5), font: '"Libre Franklin", sans-serif' }; g.type("LAST TRAIN", [0, -7], 14, o).type("HAS GONE", [0, 10], 14, o);
    for (const x of [-41, 41]) for (const y of [-19, 19]) g.circle([x, y], 1.7, { fill: look.iron, stroke: look.edge, width: 0.6 });
  });
}

// ---- The model: the lens, the three things at their true distances (105 to a meter), and the sheet
function model(g, look, ring, env) {
  const d = sharpAt(ring), X = Math.min(d, 9) * M, edge = 5.05 * M, here = clamp((6.2 - d) / 1.2), px = g.px;
  let w = view(g);
  w.shadow([170, 0, -13], 420, 150, 0.5);
  w.box({ at: [166, 0, -13], size: [730, 216, 13], color: look.wood }).done(); w = view(g);
  w.decal([-199, -108, 0], [1, 0, 0], [0, 1, 0], () => { g.line(range(8, (i) => [[0, 27 * (i + 1)], [730, 27 * (i + 1)]]).slice(0, 7), { stroke: shade(look.wood, -0.45), width: 0.8, alpha: 0.7 }); g.line(range(4, (i) => [[199 + (i + 1) * M, 0], [199 + (i + 1) * M, 15]]), { stroke: look.edge, width: 1.4 }); });
  for (const m of [1, 2, 3, 4]) w.decal([m * M, -88, 0.2], [1, 0, 0], [0, -1, 0], () => g.type(`${m} m`, [0, -5], 15, { fill: look.edge, weight: 600 })); w.done();
  const sheet = (k) => { if (k * here < 0.004) return; w = view(g); const a = k * here, y = 108, z = 246; w.face([[X, -y, 0], [X, y, 0], [X, y, z], [X, -y, z]], { flat: true, fill: look.light, color: look.light, alpha: 0.2 * a, edge: null }); w.line([[X, -y, 0], [X, y, 0], [X, y, z], [X, -y, z], [X, -y, 0]], { stroke: look.light, width: 1.6, alpha: a }); w.done(); g.glow(view().p([X, 0, 120]), 190, look.light, 0.16 * a); };
  lensOn(g, look, ring);
  const stand = [[HER, -34, (q) => person(q, look, { h: 1.66 * M, turn: -1, stand: 1 })], [SIGN, -4, (q) => q.with({ at: [0, -1.42 * M], scale: 0.42 }, () => q.rect(-6, 20, 12, 330, { fill: shade(look.iron, -0.3), stroke: look.edge, width: 1 }).rect(-49, -27, 98, 54, { r: 5, fill: look.plaster, stroke: look.edge, width: 1.2 }))], [HIM, 34, (q) => person(q, look, { h: 1.74 * M, turn: 1, stand: 1, coat: shade(look.night, -0.4), umbrella: false, scarf: false, hat: "hat", hair: shade(look.wood, -0.5), legs: shade(look.night, -0.6) })]];
  stand.reverse(); const share = stand.map(([m]) => smooth(clamp((X - m * M) / 26 + 0.5))); // how much of the sheet stands beyond each one, nearer to us
  sheet(1 - share[0]); stand.forEach(([m, y, paint], i) => {
    w = view(g); w.shadow([m * M, y, 0], 26, 14, 0.5); w.box({ at: [m * M, y, 0], size: [16, 44, 5], color: shade(look.wood, -0.3) }).done(); w = view(g);
    w.decal([m * M, y, 5], [0, -1, 0], [0, 0, -1], () => soft(g, Math.min(7, disc(m, ring) * m * 0.17), () => paint(g), [-72, -290, 72, 6])).done();
    sheet(share[i] - (share[i + 1] ?? 0));
  });
}
/** The lens on its blocks, with the ring that turns. */
function lensOn(g, look, ring) {
  let w = view(g); const on = { at: [BACK, 0, AXIS] }; w.box({ at: [BACK + 22, 0, 0], size: [40, 62, AXIS - 46], color: shade(look.wood, -0.12) }).box({ at: [BACK + 114, 0, 0], size: [30, 62, AXIS - 62], color: shade(look.wood, -0.12) }).done();
  w = view(g); lens(w, look, { ...on, ring: -ring, r: 60 }); w.done(); w = view(g);
  w.cylinder({ at: [BACK + 55, 0, AXIS], axis: "x", r: 56, h: 11, color: shade(look.iron, -0.5), n: 80 }).cylinder({ at: [BACK + 66, 0, AXIS], axis: "x", r: 56.6, h: 18, color: look.plaster, top: shade(look.brass, -0.2), n: 80, layer: 0.1 });
  // the front of the barrel stands before the bands: the same shape as in lens()
  w.lathe({ at: [BACK + 84, 0, AXIS], axis: "x", profile: [[48, 0], [48, 12], [58, 26], [60, 60], [54, 60], [48, 40]], color: look.iron, inside: shade(look.iron, -0.6), open: true, n: 64, creases: [1, 2], layer: 0.5 });
  w.decal([BACK + 124, 0, AXIS], [0, 1, 0], [0, 0, -1], () => { const q = 48; g.circle([0, 0], q, { fill: g.radial([0, 0], q, [[0, mix(look.night, look.light, 0.25)], [0.5, look.night], [1, look.edge]], [-14, -14]), stroke: look.edge, width: 1.2 }).ellipse([-15, -17], 14, 7.6, { fill: look.light, alpha: 0.5 }, -0.7).arc([0, 0], q * 0.74, 0.4, 1.3, { stroke: look.plaster, width: 1.4, alpha: 0.5 }); }, { layer: 0.51, nudge: -30 });
  const zero = rad(74), mark = (m, x, fn) => { const p = zero + rad(ring - m) * 0.95, n = [0, -Math.sin(p), Math.cos(p)]; if (w.faces(n) && p > -0.4 && p < 3.4) w.decal(onRing(p, 57, x), [1, 0, 0], [0, -Math.cos(p), -Math.sin(p)], fn, { layer: 1 }); };
  for (const m of [0.9, 1, 1.2, 1.5, 2, 3, 5, FAR]) mark(ringAt(m), 60.5, () => g.line([[3.4, 0], [5.4, 0]], { stroke: look.plaster, width: 1 }).type(m === FAR ? "∞" : String(m), [-0.8, 0], 5.6, { fill: look.plaster, weight: 600, font: '"Libre Franklin", sans-serif' }));
  for (const [m, t, c] of [[him, "him", look.edge], [her, "her", look.coat]]) mark(m, 75, () => g.line([[-8.5, 4.6], [9, 4.6]], { stroke: c, thick: 0.9 }).type(t, [0, -1.2], 9, { fill: c, italic: true }));
  w.line([onRing(zero + 0.085, 50, 85.5), onRing(zero + 0.085, 51, 97)], { stroke: look.coat, thick: 2.6, layer: 1 });
  const f = lever(ring); w.tube({ points: [onRing(f, 54, 57), onRing(f, 80, 57)], r: 3.4, color: look.brass, layer: 1.2 }).sphere({ at: onRing(f, 86, 57), r: 8.5, color: look.coat, layer: 1.3 }); w.done();
}

// ---- Inside: two points, the glass and the film. The scene is drawn short, but the law is the same: 1 / f = 1 / distance + 1 / image.
const f = 90, A = 142, meet = (u) => 1 / (1 / f - 1 / u);
function rays(g, look, ring, env, low) {
  const NEAR = env.tall ? 200 : 250, DEEP = env.tall ? 430 : 620, L1 = meet(NEAR), L2 = meet(DEEP), L = lerp(L2, L1, unlerp(her, him, ring)), slant = 0.34, him0 = [L1 + NEAR, env.tall ? 62 : 34], her0 = [L2 + DEEP, env.tall ? -84 : -30];
  g.with({ at: raysAt(env, low) }, () => {
    // film, standing at an angle, so a disc on it shows
    const S = (y, z) => [z * slant, y + z * 0.12], H = 118, B = 74; g.poly([S(-H, -B), S(-H, B), S(H, B), S(H, -B)], { fill: g.linear([-26, 0], [26, 0], [[0, shade(look.film, -0.1)], [1, shade(look.film, -0.42)]]), stroke: look.edge, width: 1.3 }).poly([S(-84, -48), S(-84, 48), S(84, 48), S(84, -48)], { fill: shade(look.night, -0.5), stroke: look.edge, width: 1 });
    for (const z of [-62, 62]) for (let y = -95; y <= 95; y += 38) g.poly([S(y - 9, z - 6), S(y - 9, z + 6), S(y + 9, z + 6), S(y + 9, z - 6)], { fill: look.ground, stroke: look.edge, width: 0.8 });
    const cone = ([x, y], c) => {
      const u = x - L, v = meet(u), P = [L - v, (-y * v) / u], hit = (e) => e + ((P[1] - e) * L) / v, t = hit(-A / 2), b = hit(A / 2), short = v < L, back = v > L ? -46 : 0, far = (e) => e + ((P[1] - e) * (L - back)) / v;
      const lay = { fill: c, blend: "screen" }; g.poly([[x, y], [L, -A / 2], [L, A / 2]], { ...lay, alpha: 0.2 });
      if (short) g.poly([[L, -A / 2], P, [L, A / 2]], { ...lay, alpha: 0.3 }).poly([P, [0, t], [0, b]], { ...lay, alpha: 0.24 }); else g.poly([[L, -A / 2], [0, t], [0, b], [L, A / 2]], { ...lay, alpha: 0.3 });
      for (const e of [-A / 2, 0, A / 2]) g.line([[x, y], [L, e], [0, hit(e)]], { stroke: c, width: 1.5, alpha: 0.95 });
      const r = Math.abs(t - b) / 2, m = (t + b) / 2; g.glow([0, m], r + 16, c, 0.5).ellipse([0, m], Math.max(2.6, r * 0.5), Math.max(3.4, r), { fill: c, alpha: lerp(1, 0.62, clamp(r / 20)) }, 0.12);
      if (r > 3) g.ellipse([0, m], Math.max(2.6, r * 0.5), Math.max(3.4, r), { stroke: c, width: 1.3, alpha: clamp((r - 3) / 6) }, 0.12);
      if (short) g.circle(P, 2.6, { fill: c, alpha: clamp((L - v) / 8) });
    };
    woman(g, look, { at: [her0[0] + 34, her0[1] - 12], size: 118, umbrella: false }); g.with({ at: [him0[0] + 26, him0[1] + 4], scale: [-1, 1] }, () => man(g, look, { size: 118, lamps: [{ yaw: 34, pitch: 38 }, { yaw: -120, pitch: 20, color: mix(look.night, look.plaster, 0.4), power: 0.6 }] }));
    cone(her0, look.coat); cone(him0, look.light);
    const R = 196, half = A / 2 + 9, th = Math.asin(half / R), bow = (k) => range(25, (i) => { const a = lerp(-th, th, i / 24); return [L + k * (R * Math.cos(a) - R * Math.cos(th)), R * Math.sin(a)]; });
    g.poly([...bow(1), ...bow(-1).reverse()], { fill: g.linear([L - 14, 0], [L + 14, 0], [[0, shade(look.night, 0.75)], [0.5, look.night], [1, shade(look.night, 0.5)]]), alpha: 0.46 }).poly([...bow(1), ...bow(-1).reverse()], { stroke: mix(look.night, look.plaster, 0.75), width: 1.5 }).line(bow(-1).slice(3, 12).map(([x, y]) => [x + 4, y]), { stroke: look.plaster, width: 2, alpha: 0.8 });
    for (const k of [-1, 1]) g.rect(L - 13, k > 0 ? half - 2 : -half - 24, 26, 26, { r: 3, fill: g.linear([L - 13, 0], [L + 13, 0], [[0, shade(look.brass, 0.25)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 });
    const near = clamp((env.view[1] - 200) / 120); g.label("film", [6, -H - 22], { size: 14, color: look.soft, alpha: near }).label("glass", [L, -half - 40], { size: 14, color: look.soft, alpha: near });
  });
}
