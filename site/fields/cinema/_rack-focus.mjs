// The two people of the picture, near enough to have faces, and the blur of a lens. Kuleshov effect borrows the people.
import { clamp, lerp, range, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { head } from "./parts.mjs";

// ---- Blur. Every point of a thing out of focus lands on the film as a disc. The picture is averaged with itself along the four directions of an eight-sided iris.
const sheets = {}, sheet = (name, w, h) => { const c = (sheets[name] ??= new OffscreenCanvas(1, 1)); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } const x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.clearRect(0, 0, w, h); return x; };
/** paint(), with every point spread over a disc `wide` across (world units). area [x0, y0, x1, y1] is all that paint touches, before the blur. */
export function soft(g, wide, paint, area) {
  const out = g.ctx, m = out.getTransform?.(); if (!m || !out.canvas || typeof OffscreenCanvas === "undefined") return paint();
  const D = wide * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); if (D < 0.7) return paint();
  let X0 = 0, Y0 = 0, X1 = out.canvas.width, Y1 = out.canvas.height;
  if (area) { const [a, b, c, d] = area, q = [[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]); X0 = Math.max(X0, Math.floor(Math.min(...xs) - D)); X1 = Math.min(X1, Math.ceil(Math.max(...xs) + D)); Y0 = Math.max(Y0, Math.floor(Math.min(...ys) - D)); Y1 = Math.min(Y1, Math.ceil(Math.max(...ys) + D)); }
  if (X1 - X0 < 2 || Y1 - Y0 < 2) return;
  const q = Math.max(1, D / 5), pad = 8, w = Math.ceil((X1 - X0) / q) + pad * 2, h = Math.ceil((Y1 - Y0) / q) + pad * 2, l = (0.61 * D) / q;
  let a = sheet("a", w, h), b = sheet("b", w, h);
  a.save(); a.setTransform(m.a / q, m.b / q, m.c / q, m.d / q, (m.e - X0) / q + pad, (m.f - Y0) / q + pad); g.ctx = a; try { paint(); } finally { g.ctx = out; a.restore(); } a.setTransform(1, 0, 0, 1, 0, 0);
  const n = l < 1.6 ? 4 : 8; b.save(); b.beginPath(); b.rect(0, 0, w, h); b.clip(); a.save(); a.beginPath(); a.rect(0, 0, w, h); a.clip();
  for (let i = 0; i < n; i++) {
    const t = (i % 4) * (Math.PI / 4) + 0.2, k = n === 4 ? l * 0.29 : i < 4 ? l / 4 : l / 8, x = Math.cos(t) * k, y = Math.sin(t) * k;
    b.globalAlpha = 0.5; b.globalCompositeOperation = "copy"; b.drawImage(a.canvas, 0, 0, w, h, x, y, w, h); b.globalCompositeOperation = "lighter"; b.drawImage(a.canvas, 0, 0, w, h, -x, -y, w, h); [a, b] = [b, a];
  }
  a.restore(); b.restore();
  out.save(); out.setTransform(1, 0, 0, 1, 0, 0); out.imageSmoothingEnabled = true; out.drawImage(a.canvas, pad, pad, w - pad * 2, h - pad * 2, X0, Y0, (w - pad * 2) * q, (h - pad * 2) * q); out.restore();
}

/** Where a place on a turned head comes out on the page: [forward, out, up], as in parts.mjs. */
const onHead = (yaw, size = 218) => ([x, y, z]) => { const a = (yaw * Math.PI) / 180; return [(x * Math.sin(a) + y * Math.cos(a)) * size, -(z - 0.45) * size]; };
const skin = (look) => mix(look.plaster, look.film, 0.24);
/** A man in a dark coat, turned to the right. at is the middle of his head, size its height from chin to crown. */
export function man(g, look, { at = [0, 0], size = 218, yaw = 52, pitch = 0, hat = true, gaze = [0.3, 0], eyes = 0.8, lamps = [{ yaw: -28, pitch: 26, power: 0.92 }, { yaw: 128, pitch: 24, color: mix(look.night, look.plaster, 0.45), power: 0.8 }], fill = 0.24, lines = 0.08 } = {}) {
  const coat = shade(look.night, -0.62), lit = shade(look.night, -0.36), line = { stroke: look.edge, width: 1.2 };
  return g.with({ at, scale: size / 218 }, () => {
    g.poly(through([[-70, 70], [-20, 62], [58, 84], [70, 130], [-40, 170], [-92, 130]], 6, true), { fill: shade(coat, -0.4) });
    head(g, look, { size: 218, yaw, pitch, eyes, gaze, lamps, fill, lines, color: skin(look), hair: shade(look.wood, -0.72) });
    if (!hat) { // hair, combed over from a parting
      const hair = shade(look.wood, -0.66), o = { fill: g.linear([-90, -130], [70, -60], [[0, shade(look.wood, -0.35)], [0.45, hair], [1, shade(hair, -0.35)]]), ...line };
      g.poly(through([[-54, -12], [-61, -2], [-68, -24], [-82, -28], [-88, -8], [-95, -40], [-91, -84], [-64, -117], [-14, -132], [38, -127], [69, -103], [78, -70], [73, -50], [64, -72], [38, -84], [4, -79], [-24, -64], [-42, -42]], 7, true), o);
      g.line([through([[-58, -106], [-10, -117], [42, -107], [69, -82]], 7), through([[-74, -86], [-34, -100], [16, -100], [52, -90]], 7), through([[-83, -58], [-62, -76], [-36, -84]], 7), through([[-85, -36], [-72, -48], [-56, -54]], 7)], { stroke: shade(look.wood, -0.1), width: 0.9, alpha: 0.6 });
    }
    // shirt and tie in the opening of the coat
    g.poly([[-8, 116], [74, 108], [100, 170], [70, 300], [6, 200]], { fill: g.linear([0, 0], [100, 0], [[0, shade(look.plaster, -0.12)], [1, shade(look.plaster, -0.42)]]), ...line });
    g.poly([[36, 138], [62, 136], [66, 156], [80, 290], [52, 290], [44, 158]], { fill: g.linear([36, 0], [80, 0], [[0, shade(look.velvet, 0.05)], [1, shade(look.velvet, -0.5)]]), ...line }).line([[43, 158], [66, 156]], { stroke: look.edge, width: 1 });
    // the coat, and its turned-up collar
    g.poly([...through([[-58, 128], [-104, 146], [-176, 172], [-226, 226], [-250, 330], [-262, 560]], 6), [-420, 1700], [440, 1700], [262, 560], ...through([[238, 330], [208, 232], [158, 186], [104, 164], [92, 176], [74, 300], [40, 240], [4, 176], [-20, 132]], 6)], { fill: g.linear([-240, 160], [230, 300], [[0, lit], [0.35, coat], [0.8, shade(coat, -0.25)], [1, coat]]), ...line });
    g.poly(through([[-86, 58], [-66, 66], [-34, 104], [6, 138], [52, 214], [68, 300], [30, 262], [-22, 206], [-92, 152], [-104, 100]], 6, true), { fill: g.linear([-100, 60], [50, 260], [[0, shade(look.night, -0.2)], [1, shade(coat, -0.05)]]), ...line });
    g.poly(through([[76, 92], [96, 104], [128, 160], [120, 210], [80, 296], [84, 220], [92, 160]], 6, true), { fill: shade(coat, 0.12), ...line });
    g.line([[-128, 210], [-120, 330], [-150, 1700]], { stroke: shade(coat, -0.6), width: 1 });
    if (hat) {
      const felt = shade(look.wood, -0.58), top = shade(look.wood, -0.3);
      g.poly(through([[-90, -62], [-92, -110], [-74, -160], [-36, -176], [4, -160], [44, -172], [80, -150], [92, -104], [92, -58], [0, -44]], 7, true), { fill: g.linear([-90, 0], [92, 0], [[0, shade(felt, -0.1)], [0.3, top], [0.62, felt], [1, shade(felt, -0.45)]]), ...line });
      g.poly([...through([[-92, -92], [-40, -78], [30, -76], [92, -90]], 6), ...through([[93, -62], [30, -48], [-40, -50], [-91, -64]], 6)], { fill: g.linear([-90, 0], [92, 0], [[0, shade(look.velvet, -0.35)], [0.35, look.velvet], [1, shade(look.velvet, -0.6)]]), stroke: look.edge, width: 0.9 });
      g.poly(through([[-150, -66], [-96, -72], [-20, -52], [66, -50], [118, -62], [134, -52], [96, -32], [20, -22], [-80, -34], [-146, -54]], 8, true), { fill: g.linear([-150, 0], [160, 0], [[0, top], [0.35, shade(top, 0.06)], [0.7, felt], [1, shade(felt, -0.4)]]), ...line });
    }
  });
}
/** The woman in the red coat, turned to the left, with or without her umbrella. */
export function woman(g, look, { at = [0, 0], size = 58, yaw = -28, pitch = 0, umbrella = true, gaze = [-0.2, 0], eyes = 0.85, lamps = [{ yaw: -34, pitch: 14, power: 0.95 }, { yaw: 120, pitch: 20, color: mix(look.night, look.plaster, 0.4), power: 0.6 }], fill = 0.34, lines = 0.03 } = {}) {
  const line = { stroke: look.edge, width: 1.1 }, hair = shade(look.edge, 0.06), red = look.coat, handle = [132, 236], top = [58, -196];
  return g.with({ at, scale: size / 218 }, () => {
    if (umbrella) {
      const R = 470, c = [30, -186], dome = range(33, (i) => { const t = (i / 32) * Math.PI; return [-Math.cos(t) * R, -(Math.sin(t) ** 0.82) * 250]; }), lip = [], back = []; for (let s = 4; s >= 0; s--) for (let q = 0; q < 8; q++) { const x = lerp(-R + (s + 1) * 0.4 * R, -R + s * 0.4 * R, q / 8), y = Math.sin((q / 8) * Math.PI); lip.push([x, -y * 42]); back.push([x, y * 20 - 24]); }
      g.with({ at: c, rot: -0.05 }, () => {
        g.poly([...back, [-R, 0], [R, 0]], { fill: shade(look.plaster, -0.66) });
        g.poly([...dome, ...lip], { fill: g.linear([-R, 0], [R, 0], [[0, shade(look.plaster, 0.22)], [0.35, look.plaster], [0.7, shade(look.plaster, -0.22)], [1, shade(look.plaster, -0.5)]]), ...line, width: 1.3 });
        g.line([-0.6, -0.2, 0.2, 0.6].map((x) => range(13, (i) => [x * R * Math.sin((i / 12) * (Math.PI / 2)), lerp(-250, 0, 1 - Math.cos((i / 12) * (Math.PI / 2)))])), { stroke: shade(look.plaster, -0.55), width: 0.9, alpha: 0.8 }); g.line([[0, -248], [0, -290]], { stroke: look.brass, thick: 9 });
      });
      g.line([handle, top], { stroke: look.edge, thick: 13 }).line([handle, top], { stroke: shade(look.wood, 0.1), thick: 9 });
    }
    g.poly(through([[4, -116], [66, -104], [104, -52], [112, 20], [104, 82], [60, 92], [-40, 88], [-92, 74], [-98, 10], [-92, -52], [-54, -102]], 8, true), { fill: hair, ...line });
    head(g, look, { size: 218, yaw, pitch, eyes, gaze, lamps, fill, lines, color: skin(look), hair });
    { const q = onHead(yaw), lip = (l, c) => g.poly(through(l.map(q), 5, true), { fill: c }); lip([[0.35, -0.074, 0.222], [0.425, -0.03, 0.247], [0.43, 0, 0.241], [0.425, 0.03, 0.247], [0.35, 0.074, 0.222], [0.41, 0, 0.217]], shade(red, -0.36)); lip([[0.35, -0.07, 0.219], [0.41, 0, 0.215], [0.35, 0.07, 0.219], [0.415, 0.03, 0.184], [0.42, 0, 0.18], [0.415, -0.03, 0.184]], shade(red, -0.12)); }
    g.poly(through([[-30, -112], [30, -112], [78, -88], [104, -30], [110, 40], [100, 86], [58, 88], [50, 30], [44, -30], [14, -66], [-40, -72], [-76, -50], [-74, -88]], 8, true), { fill: g.linear([-60, -100], [110, 40], [[0, shade(look.wood, -0.72)], [0.5, hair], [1, hair]]), ...line });
    g.poly(through([[-76, -62], [-66, -30], [-74, 20], [-70, 72], [-92, 78], [-100, 10], [-94, -44]], 7, true), { fill: hair, ...line });
    // coat
    g.poly([...through([[-62, 122], [-116, 142], [-158, 178], [-176, 260], [-190, 560]], 6), [-250, 1500], [270, 1500], [200, 560], ...through([[186, 260], [168, 178], [124, 142], [66, 120]], 6)], { fill: g.linear([-180, 0], [190, 0], [[0, shade(red, 0.12)], [0.35, red], [1, shade(red, -0.45)]]), ...line });
    g.line([[[-10, 170], [-22, 1500]], [[-128, 250], [-122, 400], [-170, 1500]]], { stroke: shade(red, -0.55), width: 1 });
    g.poly([[-70, 128], [-14, 236], [-54, 250], [-46, 214], [-88, 206]], { fill: shade(red, 0.05), ...line }).poly([[72, 124], [-10, 236], [44, 256], [38, 218], [90, 206]], { fill: shade(red, -0.2), ...line });
    for (const y of [292, 372, 452]) g.circle([14, y], 8, { fill: shade(red, -0.45), stroke: look.edge, width: 0.8 });
    // scarf
    const wool = (o) => ({ fill: g.linear([-80, 90], [80, 160], [[0, shade(look.brass, 0.2)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), ...line, ...o });
    g.poly(through([[-62, 148], [-34, 150], [-22, 250], [-30, 330], [-66, 326], [-70, 230]], 6, true), wool({})).line(range(5, (i) => [[-62 + i * 7, 326], [-64 + i * 7, 344]]), { stroke: look.brass, width: 1.2 });
    g.poly(through([[-70, 88], [-30, 112], [24, 116], [72, 88], [82, 122], [48, 156], [-10, 170], [-66, 152], [-84, 120]], 7, true), wool({})).line([through([[-74, 112], [-20, 138], [40, 134], [76, 108]], 6)], { stroke: shade(look.brass, -0.45), width: 0.9 });
    if (umbrella) { // the pole rests on her shoulder, and her hand holds it
      const by = [lerp(handle[0], top[0], 0.985), lerp(handle[1], top[1], 0.985)]; g.line([[136, 262], by], { stroke: look.edge, thick: 13, cap: "butt" }).line([[136, 262], by], { stroke: shade(look.wood, 0.12), thick: 9, cap: "butt" });
      const sleeve = through([[176, 190], [206, 300], [204, 372], [176, 372], [146, 312], [130, 262]], 7); g.line(sleeve, { stroke: look.edge, thick: 58 }).line(sleeve, { stroke: g.linear([110, 0], [230, 0], [[0, shade(red, 0.06)], [1, shade(red, -0.42)]]), thick: 53 });
      g.poly(through([[104, 262], [104, 236], [116, 216], [140, 210], [158, 222], [164, 246], [156, 268], [128, 274]], 7, true), { fill: skin(look), ...line }).line([[[106, 236], [142, 230]], [[106, 249], [144, 244]], [[112, 222], [140, 217]]], { stroke: shade(look.film, -0.35), width: 0.9 });
      g.line([[100, 270], [162, 264]], { stroke: look.edge, thick: 13 }).line([[100, 270], [162, 264]], { stroke: shade(red, -0.3), thick: 10 });
    }
  });
}
