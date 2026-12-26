import { TAU, clamp, lerp, phase, polar, range } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { FACE, PLACE, lookAt, frame, lens, hullOf, photo, print, sensor, shaft, shot } from "./parts.mjs";

// Millimeters, on the sensor. The lens never changes: it throws one round picture, R in radius, that covers a 36 by 24 frame to its corners.
// A sensor `w` wide and two thirds as high keeps what falls on it. Prints are 72 wide, whatever the sensor was.
const R = 21.65, BIG = 36, SMALL = 24, PRINT = 72, FAR = 86, GONE = 260; // GONE: where the round picture is when it is off the page
const box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const place = (tall) => (tall ? [0, 60] : [FAR + 6, 0]); // the print on the last screen
const corners = (w, h, [x, y] = [0, 0]) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
// The tower as the lens throws it, from the door to the top of the ball on its roof: 10.9 mm, whatever stands behind the lens.
const VIEW = { f: 50, at: [0, PLACE.eye, 0], pan: 7.2, rise: 5.5 }, [TOWER, FOOT] = lookAt(VIEW, PLACE.base), TOP = lookAt(VIEW, [PLACE.base[0], 35.46, PLACE.base[2]])[1];
const disc = range(90, (i) => polar(R, (i / 90) * TAU));

export default {
  ask: "Why does the same lens seem to zoom in on a camera with a smaller sensor?",
  opening: { big: 0, small: 130, w: SMALL, up: 0, down: 0, keep: 0, light: 0, lens: 0, pitch: 90, yaw: 0, out: 0, pair: 0, size: 0, last: 0 },
  title: { set: {}, frame: box(61, 46), tall: box(43, 50), at: "bl", room: [0.475, 0.04, 1.04, 0.92] },
  beats: [
    { say: "A lens throws a round picture. It lands upside down on the sensor, the chip that records it.", set: { lens: 1, pitch: 46, yaw: -16 }, frame: box(92, 114, 0, -33), tall: box(74, 104, 0, -25), at: "l" },
    { say: "The sensor is a rectangle, so it keeps only part of the circle. This one is 36\u00a0millimeters wide, and the lighthouse on it is 11\u00a0millimeters tall.", set: { size: 1 }, frame: box(52, 44.5, 4, 0), tall: box(45, 50), at: "r" },
    { say: "A smaller sensor slides in, 24\u00a0millimeters wide. The lens has not changed, so the circle has not changed.", set: { big: -130, small: 0 }, frame: box(52, 45), tall: box(45, 50), at: "l" },
    { say: "The lighthouse is still 11\u00a0millimeters tall. Only the edge of the picture is gone, and the person in the red coat with it.", set: { big: -130, small: 0, size: 1 }, frame: box(29, 18.4, -4.6, -0.3), tall: box(21, 22, -5, 0.6), at: "bl" },
    { say: "Print both at one size, and the small one grows more.", size: "l", set: { big: 0, small: 0, up: -31, down: 31, keep: 1, light: GONE, out: 1 }, frame: box(158, 122, 47, 0), tall: box(142, 152, 54, 0), at: "l" },
    { say: "Both lighthouses were 11\u00a0millimeters tall on the sensors, and here they are 22 and 33. The small picture grew 1.5\u00a0times as much, its crop factor, so everything in it looks closer.", set: { big: 0, small: 0, up: -31, down: 31, keep: 1, light: GONE, out: 1, pair: 1 }, frame: box(140, 68, FAR, 0.5), tall: box(86, 128, FAR, 0), at: "bl" },
  ],
  play: { say: "Pull the corner of the sensor. Find the size at which the lens can no longer fill it.", set: { big: 0, small: 0, w: 28, up: -170, down: 0, keep: 0, light: 0, out: 1, pair: 0, last: 1 }, frame: box(162, 66, 56, 2), tall: box(84, 116, 0, 32), at: "bl" },
  handles: [{ key: "w", min: 6, max: 44, step: 1, glide: true, label: "Width of the sensor, in millimeters", from: 7, at: (s) => [s.w / 2, s.w / 3], value: (s) => { const w = Math.round(s.w); return `${w} millimeters wide, a crop factor of ${Number((BIG / w).toFixed(2))}. ${w > BIG ? "The corners of the print are black" : w < 12 ? "The print shows only the middle of the tower" : "The picture fills the print"}`; } }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, { look, tall }) {
    const S = shot(look, { f: 50, pan: 7.2, rise: 5.5 }), w = space(g, { yaw: s.yaw, pitch: s.pitch }), flat = (fn, layer) => w.decal([0, 0, FACE], [1, 0, 0], [0, -1, 0], fn, { layer });
    const apart = tall ? 1.18 : 1, off = -70 * s.pair, chips = [{ first: true, w: BIG, x: s.big + off, y: s.up * apart }, { w: s.w, x: s.small + off, y: s.down * apart }].filter((c) => Math.abs(c.x) < 125 && Math.abs(c.y) < 125), own = s.keep > 0.001;
    // light on its way from the chip's picture to the print
    if (s.out > 0.002) for (const c of chips) fan(g, look, c, s, tall);
    // the chips
    for (const c of chips) sensor(w, look, { at: [c.x, -c.y, 0], k: c.w / BIG, sheen: 0.7, layer: 0 });
    // the round picture: bright where a chip catches it, dim where it falls beside one
    if (s.light < GONE - 1) flat(() => g.with({ at: [0, s.light] }, () => {
      const all = () => photo(g, look, S, [-R, -R, 2 * R, 2 * R], { crop: [-R, -R, 2 * R, 2 * R], flip: true, bleed: true });
      g.with({ clip: disc }, () => { all(); g.circle([0, 0], R, { fill: look.ground, alpha: 0.6 }); g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, alpha(look.edge, 0)], [0.8, alpha(look.edge, 0)], [1, alpha(look.edge, 0.55)]]) }); });
      if (!own) for (const c of chips) { const q = corners(c.w, c.w / 1.5, [c.x, c.y]); if (Math.abs(c.x) > c.w / 2 + R) continue; g.with({ clip: disc }, () => g.with({ clip: q }, all)); }
      g.circle([0, 0], R, { stroke: look.light, width: 1.3, alpha: 0.75 });
    }), 3);
    if (own) flat(() => { for (const c of chips) { const h = c.w / 1.5; photo(g, look, S, [c.x - c.w / 2, c.y - h / 2, c.w, h], { crop: [-c.w / 2, -h / 2, c.w, h], flip: true }); } }, 3.1); // once taken, the picture stays with its chip
    flat(() => { for (const c of chips) frame(g, look, [c.x - c.w / 2, c.y - c.w / 3, c.w, c.w / 1.5], { color: look.paper, width: 1.3, corner: 0.12 }); }, 3.2);
    if (s.size > 0 && !own) flat(() => { const x = TOWER - 3; g.line([[[x - 0.7, -FOOT], [TOWER - 1.4, -FOOT]], [[x - 0.7, -TOP], [TOWER - 0.5, -TOP]]], { stroke: look.paper, width: 1, alpha: s.size * 0.8 }); g.arrow([x, -FOOT], [x, -TOP], { both: true, stroke: look.paper, width: 1.6, head: 8, alpha: s.size }); g.label("11 mm", [x - 9 * g.px, -lerp(TOP, FOOT, 0.35)], { size: 17, bold: true, anchor: "end", alpha: s.size }); }, 3.4);
    // the lens, held high so that the picture can be seen
    if (s.lens > 0.002) {
      const y = 190 * (1 - s.lens) ** 1.3, z = 66 + 40 * (1 - s.lens), ring = range(40, (i) => { const [a, b] = polar(1, (i / 40) * TAU); return [[13 * a, y + 13 * b, z], [R * a, R * b, FACE + 0.1]]; });
      shaft(w, look, ring.map((q) => q[0]), ring.map((q) => q[1]), { strength: 0.4 * phase(s.lens, 0.55, 1), streaks: 9, layer: 5, dust: 30 });
      lens(w, look, { at: [0, y, z], see: S, open: 0.95, layer: 6 });
    }
    w.done();
    if (s.out > 0.002) for (const c of chips) paper(g, look, S, c, s, tall);
  },
  notes: {
    answer: "A lens throws the same round picture whatever stands behind it. A smaller sensor keeps only the middle of it. To make a print of the same size, that middle has to grow more, so everything in it looks closer. The crop factor says how much more: 1.5 means the lighthouse comes out 1.5 times as tall.",
    meet: [["The number on a phone", "A phone's \u201c24 millimeter\u201d lens is really about 7 millimeters long. The makers multiply by the crop factor so it can be compared with a larger camera."], ["Bird photography", "On a small sensor with a crop factor of 1.5, a 400 millimeter lens shows the view of a 600."], ["Dark corners", "Put a lens made for a small sensor on a large one and its circle no longer reaches the corners. They come out black."], ["35 mm film", "The sensor called full frame copies a frame of film, 36 by 24 millimeters, a size used in still cameras since the 1910s."]],
    number: ["1.5", "The crop factor of the sensor in many cameras, about 24 millimeters wide against 36 for a full frame. A 50 millimeter lens there shows the view of a 75."],
    wrong: ["A small sensor makes the lens longer.", "The lens and its picture stay the same. The sensor keeps less of that picture, and the print enlarges it more."],
    about: { name: "Crop factor", wiki: "https://en.wikipedia.org/wiki/Crop_factor" }, see: ["photography/focal-length", "photography/photosite", "optics/pinhole-camera"],
  },
};

const step = (s, c) => phase(s.out, c.first ? 0 : 0.28, c.first ? 0.74 : 1);
/** Where a chip's print is on its way. It keeps level with its chip. Then, on a wide screen, the two lie side by side with both towers on one line, and on the last screen the small one has its own place. */
const spot = (c, u, s, tall) => { const [x, y] = place(tall), k = c.first ? 0 : s.last, q = tall ? 0 : s.pair, side = c.first ? -29 : 29, level = c.first ? 2.4 : -2.35; return { x: lerp(lerp(c.x, FAR, u) + side * q, x, k), y: lerp(lerp(c.y, tall ? c.y * 0.86 : level, tall ? s.pair : q), y, k), w: lerp(c.w, PRINT, u) }; };
/** From the chip's edges to the print's: how much the picture has to grow. */
function fan(g, look, c, s, tall) {
  const u = step(s, c), p = spot(c, u, s, tall); if (u < 0.01) return; const a = corners(c.w, c.w / 1.5, [c.x, c.y]), b = corners(p.w, (p.w / 1.5) * Math.abs(Math.cos(Math.PI * u)), [p.x, p.y]);
  g.poly(hullOf([...a, ...b]), { fill: g.linear([c.x, c.y], [p.x, p.y], [[0, alpha(look.light, 0.55)], [1, alpha(look.light, 0.1)]]), alpha: 1 - phase(s.pair, 0, 0.6), stroke: alpha(look.light, 0.5), width: 1, blend: "screen" });
  const k = phase(u, 0.7, 1) * (1 - s.last) ** 3 * (1 - phase(s.pair, 0, 0.4)); if (k > 0.01) g.label(`${(PRINT / c.w).toFixed(0)} ×`, [(c.x + (c.w * 30) / 36 + FAR - PRINT / 2 - 3) / 2, c.y], { size: 21, bold: true, alpha: k });
}
/** The print leaves the chip upside down, turns over on the way, and arrives upright. Where the circle ends, nothing was recorded. */
function paper(g, look, S, c, s, tall) {
  const u = step(s, c), p = spot(c, u, s, tall); if (u < 0.01) return; const flip = -Math.cos(Math.PI * u), h = p.w / 1.5, m = 4 * clamp(u * 2), r = (R * p.w) / c.w;
  g.with({ at: [p.x, p.y], scale: [1, Math.abs(flip) < 0.02 ? 0.02 : flip] }, () => {
    print(g, look, { w: p.w, h, border: m, lift: 0.5 * clamp(u * 3), draw: (g, b) => { const ph = () => photo(g, look, S, b, { crop: [-c.w / 2, -c.w / 3, c.w, c.w / 1.5] }); if (c.w < 36.5) return ph(); g.rect(...b, { fill: look.edge }); g.with({ clip: corners(p.w, h) }, () => g.with({ clip: range(90, (i) => polar(r, (i / 90) * TAU)) }, ph)); } });
    if (s.pair > 0.4 && s.last < 0.6) { const q = p.w / c.w, x = (TOWER - 3) * q, a = phase(s.pair, 0.55, 1) * (1 - phase(s.last, 0, 0.5)); g.line([[[x - 0.8 * q, FOOT * q], [(TOWER - 1.4) * q, FOOT * q]], [[x - 0.8 * q, TOP * q], [(TOWER - 0.5) * q, TOP * q]]], { stroke: look.paper, width: 1.2, alpha: 0.85 * a }).arrow([x, FOOT * q], [x, TOP * q], { both: true, stroke: look.paper, width: 2, head: 10, alpha: a }).label(`${Math.round((FOOT - TOP) * q)} mm`, [x - 10 * g.px, lerp(TOP, FOOT, 0.35) * q], { size: tall ? 17 : 24, bold: true, anchor: "end", alpha: a }); }
    if (u > 0.6) g.type(`50 mm lens, ${Math.round(c.w)} mm sensor`, [-PRINT / 2, h / 2 + 2.1], 2.9, { anchor: "start", italic: true, fill: mix(look.edge, look.dusk, 0.3), alpha: phase(u, 0.6, 1) });
  });
  if (!c.first && s.last > 0.01) g.label(`36 ÷ ${Math.round(c.w)} = ${Number((BIG / Math.round(c.w)).toFixed(2))}`, [p.x, p.y + h / 2 + 4 + 20 * g.px], { size: 22, bold: true, alpha: s.last });
}
