import { TAU, clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bar, calipers } from "./parts.mjs";

// The field's railway, built in space so that the camera can climb above it. One unit is 2 m. The camera starts 1 unit above the rails.
// Both bars are W long and T thick on the page. Lying on the track, each would really be W × distance / C long, so three times as far is three times as long.
const C = 1000, W = 574, T = 26, NEAR = 640, FAR = (NEAR + T / 2) / 3 - T / 2, MIDDLE = 2.63, UP = 5.26, RAIL = 0.14;
const depthOf = (y) => ((1 - RAIL) * C) / (y + T / 2); // how far off a bar lies, if it is drawn y below the horizon
const meters = (z) => (2 * W * z) / C;
const BUS = ((1 - RAIL) * 2 * W) / 12 - T / 2; // where the far bar is as long as a bus. On a phone one pixel is a third of a meter there, so the bar catches on it and a finger can't slip past

function camera(rise) {
  const a = (rise * TAU) / 4, c = Math.cos(a), s = Math.sin(a), cy = c + UP * s, cz = MIDDLE * (1 - c) - 1.2 * Math.sin(2 * a);
  const scale = (h, z) => C / Math.max(0.04, (z - cz) * c + (cy - h) * s), q = (x, h, z) => { const k = scale(h, z); return [x * k, ((cy - h) * c - (z - cz) * s) * k]; };
  // the distance on the ground that shows at a height y on the page
  const ground = (y) => { const t = y / C, n = s + t * c; return n < 0.004 ? 260 : Math.min(260, cz + (cy * (c - t * s)) / n); };
  return { q, scale, ground, cz, horizon: c < 0.1 ? -1e4 : (-C * s) / c };
}

export default {
  ask: "Why does the far bar look longer?",
  opening: { rise: 0, bare: 0, up: FAR, cal: 2600, marks: 0, real: 0 },
  frame: [-330, -150, 690, 850], tall: [-300, -70, 600, 770],
  title: { set: {}, frame: [-1040, -420, 1760, 1108], tall: [-324, -300, 612, 772], at: "tl", room: [0, 0, 1, 1] },
  beats: [
    { say: "Two orange bars lie across a railroad. The far one looks longer.", at: "l", room: [0.27, 0, 1, 1], set: {} },
    { say: "Set brass calipers to the near bar.", at: "l", room: [0.27, 0, 1, 1], set: { cal: NEAR } },
    { say: "Slide them up the page. They fit the far bar exactly.", at: "l", room: [0.27, 0, 1, 1], set: { cal: FAR } },
    { size: "l", say: "The near bar covers one track. The far bar covers three.", at: "tl", room: [0, 0, 1, 1], set: { cal: -900, marks: 1 }, frame: [-312, -126, 624, 390], tall: [-306, -60, 612, 860] },
    { say: "A real track never gets narrower. So where the rails look close together, the brain takes them to be far away.", at: "l", room: [0.4, 0, 1, 1], set: { cal: -900, marks: 1, rise: 0.42 }, frame: [-300, -150, 600, 760], tall: [-250, -150, 500, 740] },
    { say: "From above, the rails run side by side. To cover three tracks out there, the far bar would have to be three times as long.", at: "l", room: [0.4, 0, 1, 1], set: { cal: -900, marks: 1, rise: 1, real: 1 }, frame: [-300, -400, 600, 780], tall: [-252, -390, 582, 780] },
    { say: "Roll up the land and leave two slanted lines. The brain still seems to read them as distance, and stretches the far bar to match. On the page the bars are equal.", at: "r", room: [0, 0, 0.72, 1], set: { cal: -900, bare: 1 }, frame: [-340, -70, 690, 780], tall: [-300, -30, 600, 730] },
  ],
  play: { say: "The number is how long a real bar would be out there. Slide the far bar to where it would be as long as a city bus, 12 meters.", at: "tl", room: [0, 0, 1, 1], set: { cal: -900, bare: 0, up: 118, real: 1 }, frame: [-700, -285, 1400, 975], tall: [-306, -80, 612, 860], low: { frame: [-700, -521, 1400, 1100] } },
  handles: [{ key: "up", min: 30, max: 575, fine: 125, label: "Place of the far bar on the page", from: 8, value: (s) => { const z = depthOf(s.up); return `A real bar there would be ${meters(z).toFixed(1)} meters long, ${Math.round(2 * z)} meters down the track`; }, at: (s) => [0, s.up], drag: ([, y]) => (Math.abs(y - BUS) < 1.5 ? BUS : y) }],
  thumb: 0, strip: [1, 3, 6, 7],
  draw(g, s, { look, view, px, tall, low }) {
    const [x0, y0, x1, y1] = view, cam = camera(s.rise), { q, scale, ground, cz, horizon } = cam, b = phase(s.bare, 0.45, 1);
    const top = Math.max(horizon, y0 - 20), near = ground(y1 + 160), far = ground(y0 - 160), edge = lerp(y1 + 60, Math.max(horizon, y0 - 90), b), roll = clamp((edge - horizon) / 760) * 40 * (b > 0 ? 1 : 0);
    const soil = mix(look.ground, look.wood, 0.2), wood = look.wood, strip = (l, r, h, z0 = near, z1 = far, hr = h) => [q(l, h, z0), q(r, hr, z0), q(r, hr, z1), q(l, h, z1)];

    // ---- the land, printed on a sheet that can be rolled up toward the horizon
    if (edge > top + 0.5) g.with({ clip: [[x0 - 9, top], [x1 + 9, top], [x1 + 9, edge], [x0 - 9, edge]] }, () => {
      g.rect(x0 - 9, top, x1 - x0 + 18, edge - top + 9, { fill: horizon > y0 - 80 ? g.linear([0, horizon], [0, horizon + 80], [[0, mix(look.ground, wood, 0.42)], [1, soil]]) : soil });
      // plowed rows, all running the way the track runs
      const row = mix(look.ground, wood, 0.33), rows = []; for (let j = 0; j < 46; j++) for (const k of [-1, 1]) { const x = k * (1.35 + 0.63 * j); rows.push(strip(x - 0.16, x + 0.16, 0)); }
      g.poly(rows, { fill: horizon > y0 - 400 ? g.linear([0, horizon + 4], [0, horizon + 210], [[0, alpha(row, 0)], [1, row]]) : row });
      // ballast and stones
      const bed = shade(mix(look.gray, look.ground, 0.5), 0.04); g.poly(strip(-1, 1, 0), { fill: bed });
      const stones = [[], [], []]; for (let i = 0; i < 1000; i++) { const z = -1.4 + (i / 1000) ** 1.5 * 16; if (z < near || z > far) continue; const k = scale(0, z), r = 0.009 + 0.015 * hash(i, 3), u = hash(i, 1) * 2 - 1; if ((r * k) / px < 0.6 || Math.abs(u) < 0.56) continue; const m = hash(i, 4) * 3; stones[i % 3].push(range(6, (j) => { const e = m + (j / 6) * TAU, w = r * (0.75 + 0.4 * hash(i * 6 + j, 8)); return q(u + w * Math.cos(e), 0, z + w * Math.sin(e) * (1 + 1.5 * (1 - s.rise))); })); }
      stones.forEach((v, i) => v.length && g.poly(v, { fill: shade(bed, [-0.3, 0.42, -0.14][i]) }));
      // sleepers, far to near
      const step = 0.3, n0 = Math.floor(near / step); let n1 = n0; while (n1 * step < far && n1 - n0 < 420 && Math.abs(q(0, 0, n1 * step)[1] - q(0, 0, (n1 + 1) * step)[1]) > 1.35 * px) n1++;
      if (n1 * step < far) g.poly(strip(-0.62, 0.62, 0.02, n1 * step), { fill: s.rise < 0.6 ? g.linear(q(0, 0, far), q(0, 0, n1 * step), [[0, mix(soil, wood, 0.5)], [1, shade(wood, -0.26)]]) : shade(wood, -0.26) });
      for (let i = n1; i >= n0; i--) {
        const z = i * step, k = scale(0, z), big = Math.abs(q(0, 0, z)[1] - q(0, 0, z + step)[1]) / px, c = shade(wood, (hash(i + 40, 5) - 0.5) * 0.22), o = big > 9 ? { stroke: look.edge, width: clamp(big / 26, 0.5, 1) } : {};
        if (z > cz + 0.2) g.poly([q(-0.62, 0, z), q(0.62, 0, z), q(0.62, 0.05, z), q(-0.62, 0.05, z)], { fill: shade(c, -0.42), ...o });
        g.poly(strip(-0.62, 0.62, 0.05, z, z + 0.13), { fill: c, ...o });
        if (big > 22) g.line(range(5, (n) => { const v = z + 0.02 + 0.022 * n, l = -0.6 + 0.5 * hash((i + 40) * 5 + n, 6); return [q(l, 0.05, v), q(l + 0.3 + 0.4 * hash((i + 40) * 5 + n, 7), 0.05, v)]; }), { stroke: shade(c, -0.4), width: 0.8, alpha: 0.7 });
        if (big > 30) for (const x of [-0.45, -0.27, 0.27, 0.45]) g.circle(q(x, 0.05, z + 0.065), 0.013 * k, { fill: shade(look.steel, -0.4) });
      }
    });
    if (horizon > y0 - 5 && b < 1) { const k = 1 - phase(b, 0.72, 1); g.line([[x0 * k - 2, horizon], [x1 * k + 2, horizon]], { stroke: look.edge, width: 1.1 }); }
    if (roll > 0.4) g.rect(x0 - 9, edge + roll * 0.55, x1 - x0 + 18, roll * 0.5, { fill: g.linear([0, edge + roll * 0.55], [0, edge + roll * 1.05], [[0, alpha(look.shadow, 0.34)], [1, alpha(look.shadow, 0)]]) }).rect(x0 - 9, edge - roll * 0.5, x1 - x0 + 18, roll * 1.1, { fill: g.linear([0, edge - roll * 0.5], [0, edge + roll * 0.6], [[0, shade(look.enamel, -0.12)], [0.25, look.enamel], [0.6, shade(look.enamel, -0.1)], [1, shade(look.enamel, -0.42)]]), stroke: look.edge, width: 1 });

    // ---- the rails stay
    const end = Math.exp(lerp(Math.log(Math.max(1, far)), Math.log(8.2), b));
    for (const k of [-1, 1]) { const i = k * 0.342, o = k * 0.378; g.poly(strip(k * 0.3, k * 0.42, 0.05, near, end), { fill: shade(look.steel, -0.45) }).poly([q(i, 0.06, near), q(i, RAIL, near), q(i, RAIL, end), q(i, 0.06, end)], { fill: shade(look.steel, -0.3), stroke: look.edge, width: 0.8 }).poly(strip(i, o, RAIL, near, end), { fill: shade(look.steel, 0.5), stroke: look.edge, width: 0.9 }); }

    // ---- poles and bars, whatever is farther away first
    const things = [], push = b > 0 ? Math.min(250, ground(edge)) * 1.04 : 0, X = 2.3, TALL = 3.2, arms = [-0.42, 0.42], posts = range(13, (i) => Math.max(4 + 8.5 * i, push)), there = 1 - phase(b, 0.8, 1);
    if (there > 0) posts.forEach((z, i) => things.push({ z, draw: () => g.with({ alpha: there }, () => {
      if (i) for (const x of arms) g.line(range(15, (n) => { const t = n / 14; return q(X + x, TALL - 0.16 - 1.36 * t * (1 - t), lerp(posts[i - 1], z, t)); }), { stroke: look.edge, width: 0.8, alpha: 0.75 });
      const p0 = q(X, 0, z), p1 = q(X, TALL, z), k0 = scale(0, z), k1 = scale(TALL, z), l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, n = [-(p1[1] - p0[1]) / l, (p1[0] - p0[0]) / l], o = { stroke: look.edge, width: clamp(k0 / 90, 0.4, 1) }, w0 = 0.075 * k0, w1 = 0.055 * k1;
      const post = [[p0[0] - n[0] * w0, p0[1] - n[1] * w0], [p1[0] - n[0] * w1, p1[1] - n[1] * w1], [p1[0] + n[0] * w1, p1[1] + n[1] * w1], [p0[0] + n[0] * w0, p0[1] + n[1] * w0]];
      g.poly(post, { fill: g.linear(post[0], post[3], [[0, shade(wood, -0.45)], [1, shade(wood, 0.1)]]), ...o });
      const a0 = q(X - 0.55, TALL - 0.36, z), a1 = q(X + 0.55, TALL - 0.36, z), k = scale(TALL - 0.36, z) * 0.06; g.poly([[a0[0], a0[1] - k], [a1[0], a1[1] - k], [a1[0], a1[1] + k], [a0[0], a0[1] + k]], { fill: wood, ...o });
      for (const x of arms) { const p = q(X + x, TALL - 0.23, z), r = 0.045 * k1; g.rect(p[0] - r, p[1] - r * 1.5, 2 * r, 3 * r, { r: r * 0.6, fill: look.enamel, ...o }); }
    }) }));
    const lay = (y, second) => {
      const z = depthOf(y), h = RAIL + ((T / 2) * z) / C, [, v] = q(0, h, z), k = (scale(h, z) * z) / C, half = (W / 2) * k, th = T * k, band = (x) => g.line([[x, v - th * 0.5], [x, v + th * 0.5]], { stroke: look.jet, thick: th * 0.22, cap: "butt" });
      things.push({ z, draw: () => {
        g.line([[-half + th * 0.7, v + th * 0.42], [half - th * 0.1, v + th * 0.42]], { stroke: look.shadow, thick: th * 0.95, alpha: 0.26, cap: "round" });
        bar(g, look, [-half + th / 2, v], [half - th / 2, v], { color: look.iris, thick: th });
        const e = half - th * 0.62; band(-e); band(e); if (second && s.marks > 0) for (const m of [-1, 1]) band(m * lerp(e, half / 3, s.marks));
        const al = s.real * (second ? 1 : phase(s.rise, 0.75, 1)); if (al <= 0) return;
        const paper = mix(soil, shade(mix(look.gray, look.ground, 0.5), 0.04), phase(1.03 * scale(0, z), half, half + 60)), text = `${meters(z).toFixed(1)} m`;
        if (tall && s.rise < 0.5) g.label(text, [24 * px - half, v - th / 2 - 15 * px], { size: 17, bold: true, alpha: al, halo: look.ground }); else { const aside = low && second, left = aside && s.rise < 0.2; /* on a phone held sideways a pole stands where the number would be. It changes sides unseen, while the camera climbs */ g.label(text, [left ? -half - 12 * px : (second ? half : Math.max(half, 0.64 * scale(0, z))) + 12 * px, v], { size: 17, bold: true, anchor: left ? "end" : "start", alpha: aside ? al * clamp(Math.abs(s.rise - 0.2) * 5) : al, halo: paper }); }
      } });
    };
    lay(NEAR, false); lay(s.up, true);
    for (const v of things.sort((m, n) => n.z - m.z)) v.draw();

    if (s.cal < y1 + 420 && s.cal > y0 - 40) calipers(g, look, [-W / 2, s.cal], [W / 2, s.cal], { side: 1, wide: 28, reach: 240 });
  },
  notes: {
    answer: "Lines that draw together look like a track running into the distance. A thing far away makes a smaller picture, so the brain seems to allow for the distance and sees the far bar as bigger. On the page both bars are the same length. That is the leading explanation of the Ponzo illusion, though not the only one.",
    meet: [["The low Moon", "The Moon looks huge near the horizon. Mario Ponzo compared it with this figure in 1912. The drawing was older, but it took his name."], ["A brain scanner", "In 2006 people saw two equal balls in a picture of a hallway. The far one looked at least 17 percent bigger, and it lit up a bigger patch of the brain's first visual area."], ["Highway lines", "The dashes painted on American highways are 3 meters long. Asked to guess, most people say about 60 centimeters."], ["Movie sets", "Builders make a short street look long by letting its walls draw together toward the back."]],
    number: ["2×", "Move a thing twice as far away and it must be twice as big to fill the same patch of your eye."],
    wrong: ["The eye measures the far bar wrong.", "The picture in the eye is right. Both bars cover the same width there. The stretching happens afterward, in the brain."],
    about: { name: "Ponzo illusion", wiki: "https://en.wikipedia.org/wiki/Ponzo_illusion" }, see: ["perception/moon-illusion", "design/vanishing-point", "cinema/forced-perspective", "photography/perspective-compression"],
  },
};
