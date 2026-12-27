import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { camera, person, strip } from "./parts.mjs";

// One stage, one lens, two people of the same height. x right, y away from the lens, z up from the boards. 87 units are 1 meter.
// Every view on the page and the picture on the film go through the same pinhole.
const R = Math.PI / 180, TALL = 140, HIM = [-57, 260], ASIDE = 0.28, METER = 260 / 3, FRONT = 72, BACK = 1230, SIDE = 420, DROP = -46;
const herAt = (far) => [ASIDE * far, far, 0];

/** An eye: turned a degrees around the stage, looking down by el, d away from the point it looks at. */
function eye({ a, el, d, py, pz }) {
  const ca = Math.cos(a * R), sa = Math.sin(a * R), ce = Math.cos(el * R), se = Math.sin(el * R), F = [-sa * ce, ca * ce, -se], X = [ca, sa, 0], U = [-sa * se, ca * se, ce], P = [0, py, pz], at = P.map((v, i) => v - F[i] * d);
  const local = (q) => { const v = [q[0] - at[0], q[1] - at[1], (q[2] ?? 0) - at[2]], m = (k) => v[0] * k[0] + v[1] * k[1] + v[2] * k[2]; return [m(X), -m(U), m(F)]; }, near = 5;
  const p = (q) => { const [x, y, z] = local(q), k = d / Math.max(near, z); return [x * k, y * k]; };
  return { at, d, p, z: (q) => local(q)[2], k: (q) => d / Math.max(near, local(q)[2]), // poly: a flat shape in space, cut off just in front of the eye
    poly: (pts) => { const l = pts.map(local), out = []; l.forEach((m, i) => { const n = l[(i + 1) % l.length]; if (m[2] >= near) out.push(m); if (m[2] >= near !== n[2] >= near) { const t = (near - m[2]) / (n[2] - m[2]); out.push(m.map((v, j) => lerp(v, n[j], t))); } }); return out.map(([x, y, z]) => [(x * d) / z, (y * d) / z]); } };
}
const pageEye = (s) => eye({ a: s.a, el: s.el, d: 2 ** s.ld, py: s.py, pz: s.pz });
/** The movie camera's own eye. When it is lifted it tips down to keep both people in the picture. */
const lensEye = (h) => { const el = (clamp((h - 8) / 142) * 9); return eye({ a: 0, el, d: 260, py: 260 * Math.cos(el * R), pz: h - 260 * Math.sin(el * R) }); };

function backdrop(g, look, E) {
  const Y = BACK + 60, W = 1700, H = 2300, low = lerp(-500, DROP, phase(E.aside, 4, 30)), at = (x, z) => E.p([x, Y, z]);
  g.poly(E.poly([[-W, Y, low], [W, Y, low], [W, Y, H], [-W, Y, H]]), { fill: g.linear(at(0, 0), at(0, 1050), [[0, mix(look.coat, look.light, 0.5)], [0.09, mix(look.night, look.light, 0.36)], [0.34, look.night], [1, shade(look.night, -0.45)]]) });
  const ring = (c, r) => range(120, (i) => at(c[0] + r * Math.cos((i / 120) * 2 * Math.PI), c[1] + r * Math.sin((i / 120) * 2 * Math.PI))), moon = [-52, 440], r = 232, m = at(...moon), k = E.k([moon[0], Y, moon[1]]);
  g.poly(range(70, (i) => { const x = -W + 2 * W * hash(i, 11), z = 330 + 1900 * hash(i, 12), words = x > 160 && x < 1100 && z > 400 && z < 760, q = words ? 0 : 3 + 4.5 * hash(i, 13); /* no star behind the title */ return [[x - q, z], [x, z - q], [x + q, z], [x, z + q]].map(([u, v]) => at(u, v)); }), { fill: look.plaster, alpha: 0.7 });
  const near = 1 - phase(E.aside, 15, 60); if (near > 0) g.glow(m, r * k * 2.6, look.light, 0.36 * near);
  g.poly(ring(moon, r), { fill: g.radial(m, r * k, [[0, shade(look.light, 0.7)], [0.8, shade(look.light, 0.45)], [1, look.light]], [m[0] - r * k * 0.3, m[1] - r * k * 0.3]) });
  for (const [x, y, q] of [[0.3, 0.12, 0.2], [-0.25, 0.4, 0.13], [-0.4, -0.25, 0.17], [0.25, -0.45, 0.1], [0.02, -0.12, 0.09]]) g.poly(ring([moon[0] + x * r, moon[1] + y * r], q * r), { fill: look.film, alpha: 0.2 });
  const hill = (seed, h, c) => g.poly(E.poly([[-W, Y, low], ...range(201, (i) => { const u = i / 200, x = -W + 2 * W * u; return [x, Y, h * (0.75 + 0.38 * Math.sin(u * 15 + seed) + 0.2 * Math.sin(u * 37 + seed * 2))]; }), [W, Y, low]]), { fill: c });
  hill(1, 120, mix(look.night, look.velvet, 0.42)); hill(4, 62, mix(look.night, look.edge, 0.55));
  if (E.aside > 20) g.poly(E.poly([[-W - 26, Y, low], [-W, Y, low], [-W, Y, H], [-W - 26, Y, H]]), { fill: shade(look.wood, -0.1), stroke: look.edge, width: 1.2 }).poly(E.poly([[-W - 26, Y, low], [W, Y, low], [W, Y, low + 26], [-W - 26, Y, low + 26]]), { fill: shade(look.wood, -0.1), stroke: look.edge, width: 1.2 }); // the sky is a painted cloth on a wooden frame
}
function stage(g, look, E) {
  const wood = shade(look.wood, -0.3), n = 21, dy = (BACK - FRONT) / n;
  for (let i = n - 1; i >= 0; i--) { const y0 = FRONT + i * dy, y1 = y0 + dy, c = shade(look.wood, -0.36 + 0.16 * hash(i, 5)); g.poly(E.poly([[-SIDE, y0, 0], [SIDE, y0, 0], [SIDE, y1, 0], [-SIDE, y1, 0]]), { fill: c, stroke: look.edge, width: 0.9 }); }
  g.poly(E.poly([[-SIDE, FRONT, DROP], [SIDE, FRONT, DROP], [SIDE, FRONT, 0], [-SIDE, FRONT, 0]]), { fill: look.ground, stroke: look.edge, width: 1.1 }).poly(E.poly([[-SIDE, FRONT, -9], [SIDE, FRONT, -9], [SIDE, FRONT, 0], [-SIDE, FRONT, 0]]), { fill: shade(look.wood, -0.5), stroke: look.edge, width: 1.1 });
  if (E.d < 600 && E.at[2] < 40) { // up close, the edge of the front board has grain
    const at = (x, z) => E.p([x, FRONT, z]);
    for (let i = 0; i < 9; i++) { const z = -1.2 - i * 0.82, bow = (x) => z + 0.34 * Math.sin(x * 0.045 + i * 0.9) + 0.2 * Math.sin(x * 0.13 + i * 2.1); g.line(range(61, (n) => { const x = -75 + n * 2.5; return at(x, bow(x)); }), { stroke: i % 3 ? look.edge : shade(look.wood, -0.18), width: 1, alpha: i % 3 ? 0.42 : 0.5 }); }
  }
  // a strip of tape in the shape of a T tells each of them where to stand
  if (E.at[2] > 3) for (const [[x, y], c] of [[HIM, look.light], [herAt(780), look.coat]]) g.poly([E.poly([[x - 20, y - 24, 0], [x + 20, y - 24, 0], [x + 20, y - 17, 0], [x - 20, y - 17, 0]]), E.poly([[x - 3.5, y - 17, 0], [x + 3.5, y - 17, 0], [x + 3.5, y + 6, 0], [x - 3.5, y + 6, 0]])], { fill: shade(c, -0.12), alpha: phase(E.at[2], 3, 30) });
  if (E.at[0] > SIDE) { g.poly(E.poly([[SIDE, FRONT, DROP], [SIDE, BACK, DROP], [SIDE, BACK, 0], [SIDE, FRONT, 0]]), { fill: wood, stroke: look.edge, width: 1.3 }); for (let i = 1; i < 6; i++) { const y = FRONT + ((BACK - FRONT) * i) / 6; g.line([E.p([SIDE, y, DROP]), E.p([SIDE, y, 0])], { stroke: look.edge, width: 1, alpha: 0.8 }); } g.poly(E.poly([[SIDE + 1, FRONT, -9], [SIDE + 1, BACK, -9], [SIDE + 1, BACK, 0], [SIDE + 1, FRONT, 0]]), { fill: shade(look.wood, -0.08), stroke: look.edge, width: 1 }); }
}
function someone(g, look, E, at, who, o = {}) {
  const f = E.p(at), k = E.k(at); if (E.z(at) < 30) return;
  g.poly(range(24, (i) => { const q = (i / 24) * 2 * Math.PI; return E.p([at[0] + 21 * Math.cos(q), at[1] + 13 * Math.sin(q), 0]); }), { fill: look.shadow, alpha: 0.42 });
  person(g, look, who === "him" ? { at: f, h: TALL * k, stand: 1, turn: 1, umbrella: false, scarf: false, hat: "hat", hair: shade(look.night, -0.5), coat: mix(look.brass, look.wood, 0.45), legs: shade(look.wood, -0.62), ...o } : { at: f, h: TALL * k, stand: 1, turn: -1, umbrella: false, ...o });
}
/** The scene as an eye sees it. ghost is a copy of her that has slid some of the way toward the lens. */
function scene(g, look, E, s, more = () => {}) {
  const her = herAt(s.far); backdrop(g, look, E); stage(g, look, E); more();
  for (const q of [["her", her], ["him", [...HIM, 0]]].sort((m, n) => E.z(n[1]) - E.z(m[1]))) someone(g, look, E, q[1], q[0]);
}

export default {
  ask: "How can two people of the same height look like a giant and a child?",
  // the page's own eye: a turns around the stage, el looks down, ld is its distance (a power of two), py and pz the point it looks at
  opening: { a: 0, el: 0, ld: Math.log2(260), py: 260, pz: 0.8, h: 0.8, level: 0, far: 780, cam: 0, dims: 0, rays: 0, copy: 0, film: 0 },
  frame: [-132, -172, 330, 196], tall: [-88, -300, 180, 338],
  title: { set: {}, frame: [-86, -168, 320, 204], tall: [-88, -262, 180, 300], at: "tr", flood: "night", on: "ground", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "He looks like a giant. She barely comes up past his knee. Yet they are exactly the same height.", at: "bl", flood: "night", on: "ground", frame: [-96, -78, 200, 112], tall: [-84, -262, 172, 302], tallRoom: [0, 0, 1, 0.86] },
    { say: "Step around to the side. She stands three times as far from the camera as he does.", at: "tl", set: { a: 66, el: 16, ld: 13, py: 560, pz: 30, cam: 1, dims: 1 }, frame: [-640, -170, 990, 420], tall: [-640, -1050, 980, 1330] },
    { say: "Two lines run from the lens to her head and her feet. Anything that fits exactly between them looks the same size to the lens.", at: "tl", set: { a: 78, el: 9, ld: 13, py: 560, pz: 30, cam: 1, rays: 1 }, frame: [-672, -170, 1010, 400], tall: [-660, -1010, 980, 1260] },
    { say: "Slide a copy of her along the lines, all the way to him. It barely comes up past his knee.", at: "bl", set: { a: 90, ld: 13, py: 560, pz: 30, cam: 1, rays: 1, copy: 1 }, frame: [-440, -128, 330, 200], tall: [-392, -262, 206, 340] },
    { say: "Three times as far away, a third as tall.", size: "l", at: "tl", set: { a: 90, ld: 13, py: 560, pz: 30, cam: 1, rays: 1, film: 1 }, frame: [-660, -520, 960, 660], tall: [-650, -1190, 930, 1380], room: [0, 0, 1, 1] },
    { say: "The floor could give it away. Lift the camera and every board between them shows.", at: "tr", flood: "night", set: { h: 150, el: 9, py: 256.8, pz: 109.3 }, frame: [-96, -118, 330, 236], tall: [-100, -130, 204, 280], room: [0, 0, 1, 1] },
    { say: "With the lens level with the boards, both pairs of feet land on one line and the gap disappears. Your eye finds no sign of distance, so it decides that she is small.", at: "tr", flood: "night", on: "ground", room: [0, 0, 1, 1], set: { level: 1 }, frame: [-104, -162, 300, 187], tall: [-88, -300, 180, 338] },
  ],
  play: { say: "Drag her until she is the giant. Then lift the camera and spoil the trick.", at: "tl", set: { a: 88, el: 2, ld: 13, py: 560, pz: 30, cam: 1, rays: 1, film: 1, level: 0 }, frame: [-660, -520, 960, 660], tall: [-650, -1190, 930, 1380], room: [0, 0, 1, 1] },
  handles: [
    { key: "far", min: 195, max: 840, label: "How far she stands from the camera", value: (s) => `She stands ${(s.far / METER).toFixed(1)} meters from the camera. He stands 3 meters from it`, from: 8, at: (s) => pageEye(s).p([...herAt(s.far).slice(0, 2), 74]), drag: (p, s) => { const sa = Math.sin(s.a * R), ca = Math.cos(s.a * R); return (p[0] + s.py * sa) / (ASIDE * ca + sa); } },
    { key: "h", min: 0.8, max: 150, label: "Height of the lens above the floor", value: (s) => { const cm = Math.round((s.h / METER) * 100); return `The lens is ${cm} centimeter${cm === 1 ? "" : "s"} above the boards`; }, from: 8, at: (s) => pageEye(s).p([0, -58, s.h + 56]), drag: (p, s) => s.pz - p[1] - 56 },
  ],
  draw(g, s, env) {
    const { look } = env, E = pageEye(s); E.aside = s.a;
    const side = phase(s.a, 40, 80); g.flood(look.ground);
    if (s.a > 0) { const a = E.p([0, FRONT, DROP]), b = E.p([0, BACK, DROP]); g.shadow([(a[0] + b[0]) / 2, a[1] + 12], Math.abs(b[0] - a[0]) * 0.55, 26, 0.5 * side); }
    const L = [0, 0, s.h], her = herAt(s.far), lines = s.rays > 0 ? phase(s.rays, 0.1, 0.8) : 0;
    const along = (to, t) => L.map((v, i) => lerp(v, to[i] ?? 0, t));
    // how far each of them stands from the lens, measured along the floor
    scene(g, look, E, s, () => { if (s.dims > 0) [[[...HIM, 0], 0.55, -15], [her, 0.66, 17]].forEach(([to, m, off], n) => { const t = phase(s.dims, 0.45 + n * 0.15, 0.8 + n * 0.2); if (t <= 0.01) return; const a = E.p([0, 0, 0]), b = E.p(along(to, t)), c = E.p(along(to, m)); g.line([a, b], { stroke: look.ink, width: 2 }); g.label(`${Math.round(to[1] / METER)} m`, [c[0], c[1] + off * g.px], { size: 22, anchor: "middle", serif: true, color: look.ink, halo: false, alpha: phase(t, 0.75, 1) }); }); });
    // the one line that both pairs of feet stand on
    if (s.level > 0) { const a = E.p([-150 * 0.5, 260, 0]), b = E.p(her), t = phase(s.level, 0.45, 1), m = (b[1] - a[1]) / (b[0] - a[0]), x0 = a[0] - 90, x1 = lerp(x0, b[0] + 160, t), y = (x) => a[1] + m * (x - a[0]); if (t > 0) g.line([[x0, y(x0)], [x1, y(x1)]], { stroke: look.light, width: 2, alpha: 0.95 }); }
    // the two lines from the lens, and the light between them
    if (lines > 0) {
      const top = [her[0], her[1], TALL], foot = her, l = E.p(L), a = E.p(along(top, lines)), b = E.p(along(foot, lines));
      g.poly([l, a, b], { fill: look.light, alpha: 0.2 }).line([[l, a], [l, b]], { stroke: look.light, width: 1.8 });
    }
    // a copy of her, always filling the space between the lines
    if (s.copy > 0) {
      const go = phase(s.copy, 0.3, 1), t = lerp(1, (HIM[1] + 46) / s.far, go), q = along(her, t), f = E.p(q), k = E.k(q) * t;
      if (go > 0) { for (const u of [0.85, 0.7, 0.55]) if (t < u - 0.02) { const c = along(her, u); person(g, look, { at: E.p(c), h: TALL * E.k(c) * u, stand: 1, turn: -1, umbrella: false, all: mix(mix(look.ground, look.light, 0.2), look.coat, 0.42 * clamp((u - 0.02 - t) / 0.1)) }); } person(g, look, { at: f, h: TALL * k, stand: 1, turn: -1, umbrella: false }); }
    }
    // the movie camera, its lens at the point where the lines meet
    if (s.cam > 0) {
      const back = 1100 * (1 - phase(s.cam, 0.55, 1)), k = 0.62, base = s.h - 50 * k, at = [0, -88 * k - back, 0], p0 = E.p([0, 0, 0]);
      if (E.z(at) > 400) {
        const w = space(g, { yaw: 90 - s.a, pitch: s.el, at: p0, scale: E.k([0, 0, 0]) });
        w.box({ at: [at[1] - 4, 0, DROP], size: [96, 60, 10], color: look.wood, layer: 0 }).cylinder({ at: [at[1] - 4, 0, DROP + 10], r: 11, h: Math.max(4, base - DROP - 16), color: look.brass, layer: 1 }).box({ at: [at[1] - 4, 0, base - 7], size: [76, 46, 7], color: look.wood, layer: 2 });
        camera(w, look, { at: [at[1], 0, base], k, layer: 3 }); w.done();
      }
    }
    // what the lens puts on the film
    if (s.film > 0) {
      const k = env.tall ? 6.5 : 3.45, drop = -1100 * (1 - phase(s.film, 0.1, 1)), at = env.tall ? [-185, -694 + drop] : [126, -420 + drop], El = lensEye(s.h), up = clamp((s.h - 8) / 142), off = lerp(23, -2, up), q = 0.285; El.aside = 0;
      const picture = (v) => v.with({ clip: [[-42, -30.5], [42, -30.5], [42, 30.5], [-42, 30.5]] }, () => v.with({ at: [-6, off], scale: q }, () => scene(v, look, El, s)));
      g.with({ at, scale: k }, () => strip(g, look, { at: [0, -76], from: 0, to: 2, picture, lit: () => 1 }));
    }
  },
  notes: {
    answer: "One stands much farther from the camera. A lens records how wide an angle each person fills, and someone three times as far away fills about a third of the angle. If the lens sits low and nothing shows the gap between them, your eye reads the far person as small and the near one as huge. The trick is called forced perspective.",
    meet: [
      ["The Lord of the Rings", "The hobbits often sat farther from the camera than Gandalf. For moving shots, parts of the set rolled along with the camera to keep the trick lined up."],
      ["Casablanca", "The airplane in the last scene is a small stand-in on a studio stage, half hidden by fog. Short actors played the ground crew so that it would look full size."],
      ["Sleeping Beauty Castle", "The one at Disneyland in California is only 23 meters tall. The bricks and windows get smaller toward the top, so it seems to reach much higher."],
      ["Vacation photos", "Holding up the Leaning Tower of Pisa works for one lens, in one place. Take a step sideways and the hands miss."],
    ],
    number: ["13 cm", "The real difference in height between the actors who played Gandalf and Frodo."],
    wrong: ["It takes a special lens or a computer.", "Any camera does it, even a phone. So does one closed eye, because a single eye judges distance poorly."],
    about: { name: "Forced perspective", wiki: "https://en.wikipedia.org/wiki/Forced_perspective" }, see: ["photography/perspective-compression", "perception/ponzo-illusion", "optics/pinhole-camera"],
  },
};
