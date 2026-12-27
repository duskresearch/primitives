// A telescope drawn to scale, a millimeter to a unit. Every ray is traced: the front lens makes a small picture of the Moon in the tube, and a small lens looks at it.
import { add, clamp, hash, lerp, phase, rad, range, TAU, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { eye, eyeAt, glass, lensAt, light, lit, parallel, turned } from "./parts.mjs";
import { facing, moon } from "./_telescope.mjs";

// ---- Sizes in millimeters. The Moon is 0.52 degrees wide in the sky.
const LONG = 900, MOON = rad(0.26), PIC = LONG * Math.tan(MOON), FAR = 1200;
const aim = (tall) => rad(tall ? 116 : 147), place = (tall) => (x, y = 0) => turn([x, y], aim(tall));
const D = place(false), H = place(true), box = ([x, y], w, h, a = 0.5, b = 0.5) => [x - w * a, y - h * b, w, h];
const lensFace = (tall) => (tall ? [285, 560] : [338, 300]), eyeFace = (tall) => add(lensFace(tall), tall ? [-20, 98] : [-98, 2]); // the front of the telescope and an eye, both face on
const skinOf = (look) => mix(mix(look.enamel, look.bone, 0.4), look.brass, 0.25);
const poster = (tall) => add(place(tall)(-FAR), tall ? [-30, 625] : [250, 408]), RING = 190, VIEW = 140, spot = (tall) => (tall ? [-14, 588] : [-56, 316]); // the eyepiece on the first screen, and the small view beside the tube
const smallHalf = (fe) => lerp(5.4, 9, clamp((fe - 10) / 4)); // how far its glass reaches
const small = (s) => LONG + s.fe + s.slide + (1 - s.lens) * 210; // where the small lens stands
const MINE = [-866, -112, 1040, 666], MINE_T = [-476, -40, 616, 950], LAST = [-906, -112, 1090, 700], LAST_T = [-476, -40, 616, 1330], [PX, PY] = poster(false), [QX, QY] = poster(true);

/** A piece of glass at its true size. */
function pane(g, look, L) { const v = L.half, F = L.faces[0]; glass(g, look, L.outline); g.poly(L.outline, { stroke: mix(look.glass, look.ink, 0.45), width: 1.2 }).line(range(13, (i) => add(F.point(lerp(0.2, 0.8, i / 12) * v), [Math.cos(L.dir), Math.sin(L.dir)], L.thick * 0.16)), { stroke: look.ink, thick: L.thick * 0.1, alpha: 0.5, cap: "round" }); }

/** What the eye sees in the eyepiece: a black field 50 degrees wide with the Moon in it. Drawn as the end of the eyepiece itself. */
function view(g, look, c, R, s, { barrel = 0, wide = 1.2, dim = 0, blur = 0, shift = 0, bare = 0, by = 1 }) {
  const a = rad(-37), e = [Math.cos(a), Math.sin(a)], W = R * wide;
  if (barrel) { // the telescope beyond it, pointing up and away from us
    const tube = (from, to, r, color, creases = []) => { g.with({ at: add(c, e, from), rot: a }, () => turned(g, look, [[0, r], ...creases.map((v) => [v, r]), [to - from, r]], color, { rot: a, creases: creases.map((_, i) => i + 1) })); g.circle(add(c, e, from), r, { fill: g.linear(add(c, e, from).map((v) => v - r * 0.7), add(c, e, from).map((v) => v + r * 0.7), [[0, lit(color, -0.4, -0.4, 0.8)], [1, lit(color, 0.45, 0.45, 0.5)]]), stroke: look.edge, width: 1.4 }); };
    tube(980, 1500, R * 1.9, look.brass, [24]); tube(640, 986, R * 1.3, look.iron, [30, 40]); tube(40, 646, R * 0.98, look.brass, [120, 128]);
    g.with({ at: c, rot: a }, () => { const y = -R * 0.3, h = R * 0.13; g.rect(176, y - h, 470, 2 * h, { fill: shade(look.brass, -0.34), stroke: look.edge, width: 1.1 }).line(range(39, (i) => [[182 + i * 12, y - h], [182 + i * 12, y + h]]), { stroke: look.edge, thick: 4.6, alpha: 0.75, cap: "butt" }).line([[176, y - h - 1.6], [646, y - h - 1.6]], { stroke: look.ink, width: 1, alpha: 0.3 }); }); // the rack its focus knob runs on
    g.circle(add(c, e, 46), W, { fill: g.linear(add(c, [-W * 0.6, -W * 0.8]), add(c, [W * 0.6, W * 0.8]), [[0, shade(look.iron, 0.12)], [0.4, shade(look.iron, -0.2)], [1, shade(look.iron, -0.6)]]), stroke: look.edge, width: 1.4 });
    g.with({ at: c, rot: a }, () => { turned(g, look, [[0, W], [46, W]], look.iron, { rot: a }); g.line(range(52, (i) => { const y = W * Math.sin(lerp(-1.5, 1.5, i / 51)); return [[6, y], [40 + Math.sqrt(W * W - y * y), y]]; }), { stroke: look.edge, width: 1.3, alpha: 0.6 }); });
  }
  g.circle(c, W, { fill: g.linear(add(c, [-W * 0.7, -W * 0.7]), add(c, [W * 0.7, W * 0.7]), [[0, shade(look.iron, 0.3)], [0.5, shade(look.iron, -0.12)], [1, shade(look.iron, -0.5)]]), stroke: look.edge, width: 1.5 });
  g.circle(c, W * 0.975, { stroke: look.ink, width: 1, alpha: 0.22 }).circle(c, R * 1.035, { fill: shade(look.iron, -0.62), stroke: look.edge, width: 1.1 }).circle(c, R, { fill: look.edge });
  const m = (LONG / s.fe) ** (s.grow ?? 1), r = (R / 25) * 0.26 * m, at = add(c, [shift * R, 0]);
  g.with({ clip: range(90, (i) => [c[0] + R * Math.cos((i / 90) * TAU), c[1] + R * Math.sin((i / 90) * TAU)]) }, () => {
    g.glow(add(at, [-0.955, 0.296], r * 0.42), r * 1.25 + 7, look.light, 0.2 * (1 - dim) * by * clamp(1 - blur * 6)); moon(g, look, { at, r, rot: Math.PI - 0.3, blur, dim });
    if (bare > 0) { const p = add(c, [-0.13 * R, -0.36 * R]); g.with({ alpha: bare }, () => moon(g, look, { at: p, r: (R / 25) * 0.26, rot: -0.3 })).label("your eyes alone", add(p, [0, 0.066 * R]), { size: 13, anchor: "middle", color: look.soft, alpha: bare }); }
  });
  g.arc(c, R * 0.94, rad(196), rad(236), { stroke: look.ink, thick: R * 0.012, alpha: 0.2, cap: "round" });
  if ((s.grow ?? 1) > 0.02) { const size = R * 0.09, text = [...`${Math.round(s.fe)} mm`], w = text.map((ch) => (ch === " " ? 0.3 * size : g.measure(ch, size, { weight: 600 }) + 0.06 * size)), all = w.reduce((p, v) => p + v, 0); let x = -all / 2; text.forEach((ch, i) => { const q = Math.PI / 2 - (x + w[i] / 2) / (R * 1.117); x += w[i]; if (ch !== " ") g.type(ch, add(c, [Math.cos(q), Math.sin(q)], R * 1.117), size, { rot: q - Math.PI / 2, fill: look.ink, weight: 600, alpha: 0.9 * (s.grow ?? 1) }); }); }
}

/** A thumb and a finger with a pea, at arm's length, in the same scale as the Moon beside them. */
function pea(g, look, m, near) {
  const skin = skinOf(look), deg = FAR * rad(1), R = 0.355 * deg, c = add(m, [27 + 420 * (1 - near) ** 1.5, 4 - 90 * (1 - near) ** 1.5]);
  const finger = (tip, a, w, nail) => g.with({ at: tip, rot: a }, () => {
    const up = [[-w * 0.98, 0], [-w * 0.86, -w * 0.5], [-w * 0.45, -w * 0.86], [w * 0.2, -w], [w * 1.7, -w * 1.02], [w * 3, -w * 1.12], [w * 4.4, -w * 1.08], [w * 6.4, -w * 1.12], [w * 10, -w * 1.22], [w * 18, -w * 1.42], [w * 40, -w * 1.95]], dn = [[w * 40, w * 1.95], [w * 18, w * 1.42], [w * 10, w * 1.22], [w * 6.4, w * 1.13], [w * 4.6, w * 1.1], [w * 3.1, w * 1.05], [w * 1.6, w * 1.12], [w * 0.4, w * 1.04], [-w * 0.45, w * 0.82], [-w * 0.86, w * 0.46]];
    const n = up.length, curve = (l) => range((l.length - 1) * 8 + 1, (i) => { const k = Math.min(l.length - 2, Math.floor(i / 8)), t = i / 8 - k, [p0, p1, p2, p3] = [l[Math.max(0, k - 1)], l[k], l[k + 1], l[Math.min(l.length - 1, k + 2)]]; return [0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3)); });
    const shape = curve([...[...up].reverse(), ...[...dn].reverse()]), tipAt = (n - 1) * 8, crown = shape.slice(0, tipAt - 2); g.poly(shape, { fill: g.linear([0, -w], [0, w], range(7, (i) => { const v = -1 + i / 3; return [i / 6, shade(lit(skin, 0, v, Math.sqrt(Math.max(0, 1 - v * v)), a), -0.42)]; })), stroke: look.edge, width: 1.4 });
    g.line(crown.map(([x, y]) => [x + w * 0.02, y + w * 0.05]), { stroke: look.light, thick: w * 0.055, alpha: 0.34 });
    if (nail) { const top = shape.slice(0, tipAt).filter(([x, y]) => x < w * 0.62 && y < -w * 0.5), k = top.length - 1, under = top.map(([x, y], i) => { const d = w * 0.23 * Math.sin((i / k) * Math.PI * 0.94 + 0.1) ** 0.55; return [x + d * 0.42, y + d]; }).reverse(); g.poly([...top, ...under], { fill: g.linear([0, -w * 1.05], [0, -w * 0.5], [[0, shade(mix(skin, look.bone, 0.62), 0.05)], [1, shade(mix(skin, look.bone, 0.4), -0.25)]]), stroke: shade(skin, -0.6), width: 1 }); }
    g.line([[2.6, 0.5], [2.95, 0.66], [3.3, 0.5]].map(([x, h]) => range(9, (i) => { const q = i / 8; return [w * (x + 0.09 * Math.sin(q * Math.PI)), -w * (0.97 - h * q)]; })), { stroke: look.edge, width: 1.1, alpha: 0.5 });
  });
  finger(add(c, [9, R + 15.6]), rad(27), 15.8, false);
  g.circle(c, R, { fill: g.radial(add(c, [-R * 0.36, -R * 0.42]), R * 1.6, [[0, shade(look.meadow, 0.42)], [0.35, shade(look.meadow, 0.14)], [1, shade(look.meadow, -0.5)]]), stroke: look.edge, width: 1.3 }).circle(add(c, [-R * 0.38, -R * 0.45]), R * 0.13, { fill: look.ink, alpha: 0.7 });
  finger(add(c, [7, -R - 13]), rad(-19), 14, true);
}

/** The telescope in its own line, light from the left. The near half of the tube slides open from the middle. */
function body(g, look, s, part) {
  const R = s.half + 7, W = R + 3.5, x1 = small(s), d = s.slide, iron = look.iron, brass = look.brass, face = (c) => lit(c, 0, 0, 1), rot = aim(g.env.tall), tail = 26, ends = LONG + d + 13, cap = Math.min(11, s.fe * 0.42);
  const wall = (shape, c, gap = 6) => { for (const k of [1, -1]) { const p = shape.map(([x, y]) => [x, k * y]); g.poly(p, { fill: face(c), stroke: look.edge, width: 1.1 }).hatch(p, { stroke: look.edge, gap, alpha: 0.4 }); } };
  const inside = (x0, x9, r) => g.rect(x0, -r, x9 - x0, 2 * r, { fill: g.linear([0, -r], [0, r], range(7, (i) => { const v = -1 + i / 3; return [i / 6, mix(look.edge, iron, 0.14 + 0.3 * v * v)]; })) });
  g.with({ rot }, () => {
    if (part === "back") {
      inside(-76, 792, R); g.poly([[792, -R], [816, -18], [816, 18], [792, R]], { fill: mix(look.edge, iron, 0.2) }); inside(780, 868, 18); inside(790 + d, ends, 15.2);
      for (const x of [150, 300, 450, 600, 730]) { const o = lerp(s.half, PIC, x / LONG) + 3.5; g.line([[x, -R], [x, R]], { stroke: mix(look.edge, iron, 0.55), width: 1 }); wall([[x - 1.2, o], [x + 1.2, o], [x + 1.2, R], [x - 1.2, R]], iron, 9); }
      return;
    }
    if (part === "small") { if (s.lens > 0) { const b = x1 - Math.min(19, s.fe - 4); inside(Math.max(b, ends + (1 - s.lens) * 210), x1 + cap, 11); wall([[b, 11], [x1 + cap, s.fe > 14 ? 11 : 9], [x1 + cap, 21], [x1 - 6, 21], [x1 - 6, 14.8], [b, 14.8]], brass, 2.4); const h = smallHalf(s.fe), k = Math.min(2.8, cap - 0.6); wall([[x1 - k, h - 0.7], [x1 - 1, h - 0.7], [x1 - 1, h + 0.2], [x1 + 1, h + 0.2], [x1 + 1, h - 0.7], [x1 + k, h - 0.7], [x1 + k, 11], [x1 - k, 11]], iron, 2.4); } return; }
    wall([[790 + d, 15.2], [ends, 15.2], [ends, 17.6], [790 + d, 17.6]], brass, 4);
    wall([[-14, R], [792, R], [816, 18.2], [868, 18.2], [868, tail], [812, tail], [790, W], [-14, W]], brass);
    wall([[-78, W + 0.6], [34, W + 0.6], [34, W + 5], [-78, W + 5]], iron); wall([[-7, s.half - 1.6], [-4.4, s.half - 1.6], [-4.4, s.half + 0.6], [4.4, s.half + 0.6], [4.4, s.half - 1.6], [7, s.half - 1.6], [7, R], [-7, R]], brass);
    // the rack and pinion that move the drawtube
    const px = 842, pr = 7, py = 17.6 + pr; g.line(range(25, (i) => 794 + d + i * 3.142).filter((x) => x < 868).map((x) => [[x, 17.6], [x, 19.4]]), { stroke: look.edge, width: 1.1 }).circle([px, py], pr + 5, { fill: face(iron), stroke: look.edge, width: 1.2 }).poly(range(56, (i) => { const a = (i / 56) * TAU - d / pr, q = i % 4 < 2 ? pr + 0.9 : pr - 1; return [px + q * Math.cos(a), py + q * Math.sin(a)]; }), { fill: face(brass), stroke: look.edge, width: 1 }).circle([px, py], 2, { fill: look.edge });
    // the near half of the shell, sliding apart
    const a = lerp(430, -92, s.cut), b = lerp(430, 990, s.cut), shell = () => { turned(g, look, [[-12, W], [40, W], [46, W], [764, W], [770, W], [791, W], [813, tail]], brass, { rot, creases: [1, 2, 3, 4, 5] }); turned(g, look, [[-78, W + 5], [-70, W + 5], [34, W + 5]], iron, { rot, creases: [1] }); turned(g, look, [[840 + d, 17.6], [ends, 17.6]], brass, { rot }); turned(g, look, [[812, tail], [868, tail]], iron, { rot, creases: [] }); };
    for (const [x0, x9] of [[-100, a], [b, 1000]]) if (x9 - x0 > 9) g.with({ clip: [[x0, -120], [x9, -120], [x9, 120], [x0, 120]] }, shell);
    if (s.cut > 0.002 && s.cut < 0.97) g.line([[[a, -W - 0.5], [a, W + 0.5]], [[b, -W], [b, W]]], { stroke: look.edge, width: 2.4 });
  });
}

export default {
  ask: "How does a telescope bring the Moon closer?",
  opening: { fe: 25, slide: 0, half: 40, cut: 1, light: 1, lens: 1, grow: 1, wedge: 0, pea: 0, far: 0, near: 0, view: 0, bare: 0, shift: 0, pupil: 0, dims: 0, big: 0 },
  frame: MINE, tall: MINE_T,
  title: { set: { fe: 10, cut: 0, light: 0, lens: 0 }, frame: [PX - 262, PY - 236, 560, 462], tall: [QX - 236, QY - 530, 472, 780], room: [0.3, 0, 1, 1] },
  beats: [
    { say: "With your eyes alone, the Moon is small. A pea held at arm's length covers it.", at: "bl", set: { fe: 10, cut: 0, light: 0, lens: 0, pea: 1 }, frame: box(D(-FAR), 176, 112, 0.36, 0.46), tall: box(H(-FAR), 116, 130, 0.36, 0.44) },
    { say: "At the front of the tube, a wide lens catches moonlight. It bends the light inward, so it meets near the other end.", at: "tl", set: { lens: 0 }, frame: MINE, tall: MINE_T, room: [0, 0, 1, 1] },
    { say: "Where the light meets, it makes a picture of the Moon, hanging in the air inside the tube. It is upside down and 8 millimeters wide, the size of a pea.", at: "r", set: { lens: 0 }, frame: box(D(LONG), 22.5, 14, 0.5), tall: box(H(LONG), 14, 19) },
    { say: "The picture is 900 millimeters behind the lens. From that far away, it would look as small as the Moon in the sky.", at: "tl", set: { lens: 0, wedge: 1, far: 1, view: 1, grow: 0 }, frame: MINE, tall: MINE_T, room: [0, 0, 1, 1] },
    { say: "Now a small lens goes in, 25 millimeters from the picture. It is a magnifying glass, so your eye can look at the picture from that close.", at: "br", set: { wedge: 1, near: 1, view: 1, grow: 0 }, frame: box(D(930), 92, 58), tall: box(H(932), 58, 84) },
    { say: "From 36 times closer, the picture looks 36 times as wide.", size: "l", at: "l", set: { near: 1, wedge: 1, view: 1, bare: 1, shift: 0.32 }, frame: box(spot(false), 226, 141, 0.45), tall: box(spot(true), 156, 190, 0.32, 0.46), room: [0, 0, 1, 1] },
    { say: "Spread that wide, the Moon would look dim. But the front lens is 80 millimeters across, so it takes in about 130 times as much light as the 7 millimeter pupil of your eye.", at: "bl", set: { view: 1, pupil: 1 }, frame: [190, 239, 230, 144], tall: [223, 486, 124, 206], room: [0, 0, 1, 1] },
    { say: "The Moon is as far away as ever. The front lens makes a picture of it inside the tube, and the small lens lets you look at that picture from up close.", at: "tl", set: { view: 1, far: 1, near: 1 }, frame: MINE, tall: MINE_T, room: [0, 0, 1, 1] },
  ],
  play: { say: "Slide the small lens until the Moon is sharp. Swap in the stronger one, and the Moon grows but goes dim. Then widen the front lens to win some light back.", at: "tl", set: { view: 1, far: 0, near: 0, slide: 26, dims: 1, big: 1 }, frame: LAST, tall: LAST_T, room: [0, 0, 1, 1] },
  handles: [
    { key: "slide", min: -55, max: 55, label: "The small lens, in millimeters from its best place", from: 9, keeps: true, value: (s) => (Math.abs(s.slide) < 2 ? "The small lens is in its best place, and the Moon is sharp" : `${Math.abs(Math.round(s.slide))} millimeters too ${s.slide > 0 ? "far from" : "close to"} the picture, and the Moon is blurred`), at: (s, env) => place(env.tall)(small(s), 21) },
    { key: "half", min: 25, max: 60, label: "Half the width of the front lens, in millimeters", from: 9, keeps: true, value: (s) => `The front lens is ${Math.round(s.half * 2)} millimeters wide, and lets in ${Math.round(((s.half * 2) / 7) ** 2)} times as much light as your pupil`, at: (s, env) => place(env.tall)(0, s.half + (env.tall ? 19 : 11)) },
  ],
  choices: true, buttons: [
    { name: "strong", label: "10 mm lens", from: 9, lasts: 1, set: { fe: 10 }, says: "The Moon now looks 90 times as wide as it does to your eyes alone, and dimmer" },
    { name: "weak", label: "25 mm lens", from: 9, lasts: 1, set: { fe: 25 }, says: "The Moon now looks 36 times as wide as it does to your eyes alone, and brighter" },
  ],
  thumb: 0, strip: [1, 3, 6, 8],
  draw(g, s, env) {
    const { look, tall } = env, T = place(tall), A = aim(tall), u = [Math.cos(A), Math.sin(A)], [vx0, vy0, vx1, vy1] = env.view, sees = (p, r) => p[0] + r > vx0 && p[0] - r < vx1 && p[1] + r > vy0 && p[1] - r < vy1;
    g.flood(look.ground);
    for (let i = 0; i < 700; i++) { const p = [lerp(-1500, 2100, hash(i, 1)), lerp(-1700, 1300, hash(i, 2))]; if (sees(p, 2) && !(Math.abs(p[0] - (tall ? -10 : -56)) < 95 && Math.abs(p[1] - (tall ? 474 : 143)) < 20)) g.dot(p, 0.6 + 1.1 * hash(i, 3) ** 4, look.ink, { alpha: 0.14 + 0.5 * hash(i, 4) ** 3 }); }
    if (s.light <= 0 && sees(add(poster(tall), [330, -250]), 900)) view(g, look, poster(tall), RING, { fe: 10 }, { barrel: 1 });
    const sky = T(-FAR); if (sees(sky, 700)) { g.glow(sky, 26, look.light, 0.22); moon(g, look, { at: sky, r: FAR * Math.tan(MOON), rot: -0.3, night: look.ground }); if (s.pea > 0) pea(g, look, sky, s.pea); }
    if (sees(T(100), 1050)) {
      const x1 = small(s), F = lensAt({ at: T(0), dir: A, f: LONG, half: s.half, rim: 5 }), E = lensAt({ at: T(x1), dir: A, f: s.fe, half: smallHalf(s.fe), rim: 1.6 }), pupil = x1 + s.fe + (s.fe * s.fe) / LONG, Y = eyeAt({ at: T(pupil + 9.64), dir: A + Math.PI, k: 0.1, pupil: 5 });
      // the stand, down to the ground
      const hold = T(560), foot = [hold[0], hold[1] + 900], w = s.half + 10; g.with({ at: hold, rot: Math.PI / 2 }, () => turned(g, look, [[0, 13], [w + 26, 13], [w + 32, 19], [w + 44, 19], [w + 50, 15], [900, 15]], look.iron, { rot: Math.PI / 2, creases: [2, 3, 4] }));
      body(g, look, s, "back"); if (s.lens > 0) { body(g, look, s, "small"); eye(g, look, Y, { part: "back" }); }
      // moonlight: one beam for each edge of the Moon and one for its middle
      const reach = phase(s.light, tall ? 0.1 : 0, 0.9) * 3000 + 1, start = 1150, things = s.lens > 0 ? [F, E, Y] : [F], h = s.half * 0.96;
      const beams = [-1, 1, 0].map((k) => { const a = A + k * MOON, d = [Math.cos(a), Math.sin(a)], o = (y) => add(T(0, y), d, -start); return parallel(o(-h), o(h), a, 11, things, { far: s.lens > 0 ? 60 : 1900 }); });
      if (s.light > 0) for (const b of beams) light(g, look, b, { reach: s.light < 1 ? reach : s.lens > 0 ? Infinity : 3000, from: tall ? lerp(60, start - 150, phase(s.light, 0.5, 1)) : 60, soft: tall ? 110 : 420, strength: 0.36, lines: 0.3 });
      // how wide the picture looks from each lens
      if (s.wedge > 0) g.with({ alpha: s.wedge }, () => { const p = T(LONG, PIC), q = T(LONG, -PIC), draw = (o) => g.poly([o, p, q], { fill: look.enamel, alpha: 0.3 }).line([p, o, q], { stroke: look.enamel, width: 1.5 }); if (s.far > 0) g.with({ alpha: s.far }, () => draw(T(0))); if (s.near > 0) g.with({ alpha: s.near }, () => draw(T(x1))); });
      if (s.light > 0.9) g.with({ at: T(LONG), rot: A, scale: [0.58, 1], alpha: phase(s.light, 0.9, 1) }, () => { g.glow([0, 0], PIC * 1.7, look.light, 0.3); moon(g, look, { at: [0, 0], r: PIC, rot: 0, night: mix(look.edge, look.iron, 0.12) }); });
      pane(g, look, F); if (s.lens > 0) { pane(g, look, E); eye(g, look, Y, { part: "front" }); }
      body(g, look, s, "front");
      const size = (x0, x9, y, text, v) => { if (v <= 0) return; const px = env.px, k = 5 * px, m = (x0 + x9) / 2; g.with({ alpha: v }, () => g.line([[T(x0, y), T(x9, y)], [T(x0, y - k), T(x0, y + k)], [T(x9, y - k), T(x9, y + k)]], { stroke: look.ink, width: 1.1, alpha: 0.75 }).type(text, T(m, y + 12 * px), 15 * px, { rot: A - Math.PI, fill: look.ink, weight: 500 })); };
      size(0, LONG, s.half + 34, "900 mm", s.far); size(LONG, LONG + s.fe, lerp(6.4, 46, clamp((env.px - 0.12) / 0.5)), "25 mm", s.near);
    }
    if (s.pupil > 0) { const p = eyeFace(tall); g.with({ alpha: clamp(s.pupil * 9) }, () => { facing(g, look, lensFace(tall), p, s.pupil, skinOf(look)); g.label("your eye, at the same scale", add(p, [0, 24 + 8 * env.px]), { size: 14, anchor: "middle", color: look.soft }); }); }
    if (s.view > 0) { // what the eye at the end of the tube sees
      const mid = [(vx0 + vx1) / 2, (vy0 + vy1) / 2], big = tall ? s.big : 0, V = VIEW * (1 + 0.3 * big), run = s.view >= 1 && s.grow > 0 && s.grow < 1 ? 1 - phase(s.grow, 0.5, 1) : 0; // on the way there it comes in beside us, so the page is never empty
      const home = add(add(spot(tall), [4 * big, 124 * big]), [tall ? 0 : 1, tall ? 1 : 0], (1 - s.view) * 760), beside = add(mid, [320 * (1 - phase(s.grow, 0, 0.94)), 0]), c = [lerp(home[0], beside[0], run), lerp(home[1], beside[1], run)], lets = Math.min(7, (2 * s.half * s.fe) / LONG), dim = s.dims * clamp(1 - (lets / 3.33) ** 0.6, 0, 0.8), blur = (Math.abs(s.slide) * s.half) / LONG / PIC;
      if (sees(c, 260)) { view(g, look, c, V, s, { wide: 1.17, dim, blur, shift: s.shift, bare: s.bare }); if (!s.bare) g.label("what you see", add(c, [0, env.low ? V * 1.17 + 15 * env.px : -V * 1.17 - 13 * env.px]), { size: 13, anchor: "middle", color: look.soft }); }
    }
  },
  notes: {
    answer: "A telescope makes a small, sharp picture of the Moon inside its tube, with a wide lens at the front. At the other end, a magnifying lens lets your eye look at that picture from very close. When that lens is 36 times closer to the picture than the front lens is, the Moon looks 36 times as wide.",
    meet: [
      ["Galileo", "His first telescope, in 1609, made things look about 3 times as wide, and later ones reached about 30. With his telescopes he found mountains on the Moon and four moons that circle Jupiter."],
      ["The largest lens", "The largest lens telescope ever used for astronomy is at Yerkes Observatory in Wisconsin. Its front lens is about 1 meter wide, and it opened in 1897."],
      ["Mirrors", "The biggest telescopes gather light with a curved mirror. A mirror can be held up from behind, but a lens can be held only by its rim, and a wide one sags under its own weight."],
      ["Binoculars", "Two short telescopes side by side. Glass prisms between the lenses turn each picture the right way up."],
    ],
    number: ["36×", "The front lens needs 900 millimeters to bring light together and the small one needs 25. Divide the first by the second and you know how many times wider things look."],
    wrong: ["The best telescope is the one that magnifies the most.", "Any telescope can magnify more with a stronger small lens, but the picture gets dimmer and softer. A wider front lens is what lets you see more."],
    about: { name: "Refracting telescope", wiki: "https://en.wikipedia.org/wiki/Refracting_telescope" }, see: ["perception/moon-illusion", "astronomy/tidal-locking", "optics/magnifier", "optics/concave-mirror"],
  },
};
