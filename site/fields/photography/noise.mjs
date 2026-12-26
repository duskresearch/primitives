// One evening, drawn as the separate photons it is made of. Twelve by eight cells of plain sky are counted and stacked into towers. Seen from above, those towers are the picture.
// One unit is a hundredth of a millimeter on the sensor. A cell is 12 units wide here, much larger than life. The towers are drawn 25 units to a cell and scaled by K.
import { clamp, gauss, hash, lerp, mod, phase, polar, range, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { SPEEDS, colorAt, print, shot } from "./parts.mjs";

// ---- Counting. k doublings of light; k = 0 leaves 0.6 photons in a cell of sky, k = 10 leaves 614.
const C = 25, NX = 12, NY = 8, K = 12 / C, I0 = 214, J0 = 56, PC = [840, -480], PW = NX * C, PH = NY * C, H = 74, SEED = 9, DIM = Math.log2(10), LOT = Math.log2(1000);
const mean = (k) => 0.6 * 2 ** k, tally = (m, z) => Math.max(0, m + z * Math.sqrt(m) + (z * z - 1) / 6); // chance, the way it falls when separate things arrive on their own (Poisson)
/** A frame around the towers, in their own units. */
const about = (x, y, w, h) => [PC[0] + x * K, PC[1] + y * K, w * K, h * K];
const LUCK = range(NX * NY, (i) => gauss(i, SEED)), SIX = LUCK.map((z) => Math.round(tally(6, z)));
const few = (m, z) => { const v = tally(m, z); return m > 40 ? v : lerp(Math.round(v), v, clamp((m - 25) / 15)); };
const LOW = 2 * NX + 7, HIGH = 2 * NX + 6; // neighbors: one caught 1 photon, the other 11
// ---- The place as a grid of 300 by 200 small cells: the light in each, as red, green and blue bytes
const GX = 300, GY = 200, SIZE = 12, grids = new WeakMap();
function grid(S) {
  let v = grids.get(S); if (v) return v; v = new Uint8ClampedArray(GX * GY * 4);
  if (typeof OffscreenCanvas === "undefined") for (let j = 0; j < GY; j += 5) for (let i = 0; i < GX; i += 5) { const c = colorAt(S, -18 + (i + 2.5) * 0.12, -12 + (j + 2.5) * 0.12), rgb = [1, 3, 5].map((e) => parseInt(c.slice(e, e + 2), 16)); for (let b = 0; b < 5; b++) for (let a = 0; a < 5; a++) v.set(rgb, ((j + b) * GX + i + a) * 4); }
  else {
    const c = new OffscreenCanvas(GX, GY).getContext("2d", { willReadFrequently: true }); c.setTransform(1 / 0.12, 0, 0, 1 / 0.12, GX / 2, GY / 2);
    for (const l of S.layers) { let f = l.c; const m = l.lin ?? l.rad; if (m) { f = l.lin ? c.createLinearGradient(...m[0], ...m[1]) : c.createRadialGradient(...m[0], 0, ...m[0], m[1]); for (const [t, col, q = 1] of m[2]) f.addColorStop(clamp(t), q >= 0.999 ? col : alpha(col, q)); } c.fillStyle = f; c.globalAlpha = l.a ?? 1; c.beginPath(); l.p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); }
    v.set(c.getImageData(0, 0, GX, GY).data);
  }
  grids.set(S, v); return v;
}
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), LIN = range(256, (i) => lin(i / 255)), GAMMA = range(2049, (i) => { const v = i / 2048; return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); });
// ---- The whole view in photons. Where the picture is brighter, more of them have landed
const MANY = 15000, dots = new WeakMap();
function photons(S, look) {
  let v = dots.get(S); if (v) return v; const G = grid(S), sum = new Float64Array(GX * GY); let t = 0;
  for (let q = 0; q < GX * GY; q++) { const x = -18 + (q % GX) * 0.12, y = -12 + Math.floor(q / GX) * 0.12, Y = 0.21 * LIN[G[q * 4]] + 0.72 * LIN[G[q * 4 + 1]] + 0.07 * LIN[G[q * 4 + 2]]; t += Math.max(Y, 0.004) ** 2.1 * lerp(0.03, 1, phase(x, -9.5, 1)) * (1 - 0.85 * phase(x, 12.5, 18)) * (1 - 0.75 * phase(y, 4.5, 10)); sum[q] = t; }
  const kinds = [look.paper, mix(look.light, look.paper, 0.25), look.light, mix(look.light, look.dusk, 0.42), mix(look.leather, look.light, 0.22)];
  v = kinds.map((color) => ({ color, list: [] })); for (let i = 0; i < MANY; i++) { const u = ((i + hash(i, 61)) / MANY) * t; let a = 0, b = GX * GY - 1; while (a < b) { const m = (a + b) >> 1; if (sum[m] < u) a = m + 1; else b = m; } const [r, gr] = [LIN[G[a * 4]], LIN[G[a * 4 + 1]]], kind = r > gr * 3.6 ? 4 : gr > 0.6 ? 0 : gr > 0.4 ? 1 : gr > 0.24 ? 2 : 3; v[kind].list.push([-1800 + ((a % GX) + hash(i, 62)) * SIZE, -1200 + (Math.floor(a / GX) + hash(i, 63)) * SIZE, 0.7 + 0.6 * hash(i, 64), hash(i, 65)]); }
  dots.set(S, v); return v;
}
// ---- The picture made of counts: every small cell counts red, green and blue light, each with its own luck
const FATE = Float32Array.from({ length: GX * GY * 3 }, (_, q) => clamp(gauss(q, 71), -2.8, 2.8)); let sheet;
LUCK.forEach((z, i) => { const q = ((J0 + Math.floor(i / NX)) * GX + I0 + (i % NX)) * 3; for (let e = 0; e < 3; e++) FATE[q + e] = clamp(z + 0.4 * FATE[q + e], -2.8, 2.8); }); // the towers keep their luck in the picture
/** The counted picture at `k`, brightened to match. As in a camera, half of the stray color is smoothed away between neighbors. */
function counted(S, k) {
  if (typeof OffscreenCanvas === "undefined") return null; const key = Math.round(k * 50) / 50; if (sheet?.S === S && sheet.key === key) return sheet.canvas;
  const canvas = sheet?.canvas ?? new OffscreenCanvas(GX, GY), c = canvas.getContext("2d"), image = c.createImageData(GX, GY), G = grid(S), N = mean(key) * 5;
  for (let q = 0; q < GX * GY; q++) {
    const d = [0, 0, 0], b = [0, 0, 0]; for (let e = 0; e < 3; e++) { b[e] = LIN[G[q * 4 + e]]; d[e] = (few(b[e] * N, FATE[q * 3 + e]) / N - b[e]) / (b[e] + 0.02); } const even = (d[0] + d[1] + d[2]) / 3;
    for (let e = 0; e < 3; e++) image.data[q * 4 + e] = GAMMA[Math.round(clamp(b[e] + (b[e] + 0.02) * (even + (d[e] - even) * 0.5)) * 2048)]; image.data[q * 4 + 3] = 255;
  }
  c.putImageData(image, 0, 0); sheet = { S, key, canvas, data: image.data }; return canvas;
}
/** The color of one tower in the picture, or null where nothing can be counted. */
const dotAt = (S, k, i) => { if (!counted(S, k)) return null; const q = ((J0 + Math.floor(i / NX)) * GX + I0 + (i % NX)) * 4; return `#${[0, 1, 2].map((e) => sheet.data[q + e].toString(16).padStart(2, "0")).join("")}`; };
/** How far each cell lies from the towers, with a little chance of its own, so the picture spreads with a ragged edge. */
let reach, veil; const reaches = () => (reach ??= Float32Array.from({ length: GX * GY }, (_, q) => { const d = Math.hypot(Math.max(0, Math.abs(-1794 + (q % GX) * SIZE - PC[0]) - 72), Math.max(0, Math.abs(-1194 + Math.floor(q / GX) * SIZE - PC[1]) - 48)); return d + Math.min(0.7 * d, 210) * hash(q, 90) ** 2; }));
/** The picture spreads outward from the towers, cell by cell. On a wide page it stops short of the words until it is printed. */
function grainy(g, S, s, tall) {
  let pic = counted(S, s.k); if (!pic) return; const { ctx } = g, run = 72 * 52 ** clamp((s.pic - 0.4) / 0.4) - 72, hem = tall ? 1 : phase(s.print, 0.3, 0.75);
  if (run < 3500 || hem < 1) {
    const far = reaches(), data = sheet.data.slice(); for (let j = 0; j < GY; j++) { const from = Math.round(lerp((1950 - 150 * hash(j, 91)) / SIZE, 0, hem)); for (let i = 0; i < GX; i++) if (i < from || far[j * GX + i] > run) data[(j * GX + i) * 4 + 3] = 0; }
    veil ??= new OffscreenCanvas(GX, GY); veil.getContext("2d").putImageData(new ImageData(data, GX, GY), 0, 0); pic = veil;
  }
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(pic, -1800, -1200, 3600, 2400); ctx.restore();
}
// ---- Where each photon lies in its cell: scattered, but never on top of another
const LIE = SIX.map((n, i) => { const out = []; for (let k = 0; k < n; k++) { let best = null, far = -1; for (let j = 0; j < 9; j++) { const q = [2.6 + 19.8 * hash(i * 400 + k * 12 + j, 67), 2.6 + 13.4 * hash(i * 400 + k * 12 + j, 68)], d = Math.min(99, ...out.map((o) => Math.hypot(o[0] - q[0], o[1] - q[1]))); if (d > far && (j < 5 || far < 3.6)) { far = d; best = q; } } out.push(best); } return out; });
// ---- The dial that sets how long the shutter stays open
const RD = 640, BIG = 1.45, dialAt = (tall) => (tall ? [0, 2500] : [2740, 60]), slot = (k) => 10 - k, rimAngle = (k) => (-slot(k) / 11) * TAU - Math.PI / 2;

export default {
  ask: "Why do pictures taken in the dark come out grainy?",
  live: true, still: 1.7,
  opening: { pitch: 90, yaw: 0, near: 0, fill: 0, rain: 0, nums: 0, rise: 0, k: DIM, pic: 0, print: 0, dial: 0 },
  frame: [-1000, -1180, 2750, 2360], tall: [-560, -1180, 1900, 2360],
  title: { set: {}, frame: [-560, -1130, 2060, 1880], tall: [-20, -1130, 1240, 1800], room: [0.3, 0, 1, 1], at: "bl" },
  beats: [
    { say: "Light arrives in separate bits called photons. After dark only a few reach each cell of the sensor. All the cells here look at the same plain patch of sky.", set: { pitch: 40, yaw: -24, near: 1, fill: 0.6, rain: 1 }, frame: about(-158, -170, 316, 270), tall: about(-150, -200, 300, 330), at: "l" },
    { say: "One cell caught 11 photons and the cell beside it caught 1. Nothing aims a photon, so where each one lands is up to chance.", set: { near: 1, fill: 1, nums: 1 }, frame: about(-28, -92, 186, 130), tall: about(-30, -88, 110, 140), at: "r" },
    { say: "Stack each cell's photons into a tower. An even sky ought to make a flat roof, but chance makes peaks and gaps.", set: { pitch: 30, yaw: -31, near: 1, fill: 1, rise: 1 }, frame: about(-178, -216, 356, 320), tall: about(-165, -230, 330, 350), at: "l" },
    { say: "Seen from above, tall towers are the bright specks called noise.", size: "l", set: { pitch: 30, yaw: -31, near: 1, fill: 1, rise: 1, pic: 1 }, frame: [-60, -960, 1130, 1010], tall: [150, -1000, 900, 1100], at: "l", room: [0.3, 0, 1, 1] },
    { say: "Now let in a hundred times more light, and draw the towers to the same average height. Each cell holds about 600 photons, and chance shifts that by only 25 or so.", set: { pitch: 30, yaw: -31, near: 1, fill: 1, rise: 1, k: LOT }, frame: about(-184, -216, 392, 320), tall: about(-165, -230, 330, 350), at: "r" },
    { say: "The cure is more light: a longer shutter, a wider opening, a lamp. When every cell holds hundreds of photons, a few more or less by chance no longer show.", set: { pitch: 30, yaw: -31, near: 1, fill: 1, rise: 1, pic: 1, print: 1, k: LOT }, frame: [-1960, -1360, 3920, 2720], tall: [-1130, -1360, 2200, 2720], at: "r" },
  ],
  play: { say: "Turn the dial to the shortest time that still gives a smooth picture. 1000 means a thousandth of a second, and every picture is brightened to match.", room: [0.03, 0.09, 0.97, 0.72], set: { pitch: 30, yaw: -31, rise: 1, near: 1, fill: 1, pic: 1, print: 1, k: 3, dial: 1 }, frame: [-1960, -1330, 5440, 2670], tall: [-1960, -1360, 3920, 4860], at: "bl" },
  handles: [{ key: "k", min: 0, max: 10, step: 1, glide: true, label: "How long the shutter stays open, in doublings", from: 7, value: (s) => { const v = SPEEDS[clamp(Math.round(slot(s.k)), 0, 10)], n = mean(s.k); return `${v === 1 ? "One second" : `1/${v} second`}. A cell of plain sky catches ${n < 1 ? "one photon or none" : `about ${Math.round(n)} photons, give or take ${Math.max(1, Math.round(Math.sqrt(n)))}`}`; }, at: (s, env) => polar(RD * 0.95 * (env.tall ? BIG : 1), rimAngle(s.k) + 0.3, dialAt(env.tall)), drag: (p, s, env) => { const c = dialAt(env.tall), a = Math.atan2(p[1] - c[1], p[0] - c[0]) - 0.3, k = 10 - mod((-(a + Math.PI / 2) / TAU) * 11, 11), near = [k - 11, k, k + 11].reduce((b, v) => (Math.abs(v - s.k) < Math.abs(b - s.k) ? v : b)); return clamp(near, 0, 10); } }],
  thumb: 0, strip: [2, 3, 4, 6],
  draw(g, s, env) {
    const { look, view: v } = env, S = shot(look), t = env.t ?? 0, up = phase(s.pic, 0, 0.38), eye = { yaw: s.yaw * (1 - up), pitch: lerp(s.pitch, 90, up) }, w = space(g, { ...eye, at: PC }), O = w.p([0, 0, 0]), X = w.p([1, 0, 0]), Y = w.p([0, -1, 0]), at = (x, y) => { const a = x - PC[0], b = y - PC[1]; return [O[0] + (X[0] - O[0]) * a + (Y[0] - O[0]) * b, O[1] + (X[1] - O[1]) * a + (Y[1] - O[1]) * b]; };
    // ---- the evening in photons
    const thin = 1 - 0.8 * s.near; if (s.pic < 0.97) {
      const { ctx } = g, size = g.px * lerp(env.thumb ? 0.9 : 1.45, 2, s.near); ctx.save(); ctx.globalAlpha *= thin * (1 - phase(s.pic, 0.45, 0.97)); for (const { color, list } of photons(S, look)) {
        ctx.fillStyle = color; ctx.beginPath(); for (const [x, y, r, when] of list) { const q = at(x, y); if (q[0] < v[0] || q[0] > v[2] || q[1] < v[1] || q[1] > v[3] || (s.near > 0.02 && Math.abs(x - PC[0]) < 78 && Math.abs(y - PC[1]) < 54)) continue; const u = (when + t * 0.11) % 1, R = size * r * (u < 0.05 ? 1 + 1.3 * Math.sin((u / 0.05) * Math.PI) : 1); ctx.moveTo(q[0] + R, q[1]); ctx.arc(q[0], q[1], R, 0, TAU); } ctx.fill();
      } ctx.restore();
    }
    // ---- the towers. The eye climbs until it looks straight down on them, and each roof takes the color it has in the picture
    if (s.near > 0.02 && s.pic < 0.5) g.with({ at: PC, scale: K }, () => { const n = space(g, { ...eye, at: [0, 0] }), u = phase(s.pic, 0.08, 0.36); patch(g, n, look, { ...s, pitch: eye.pitch }, t, (i, c) => { const d = u > 0 ? dotAt(S, s.k, i) : null; return d ? mix(c, d, u) : c; }); n.done(); });
    // ---- the picture, counted cell by cell. It runs outward from the towers, and the paper slides out from under it last
    if (s.pic > 0.36) {
      const hem = phase(s.pic, 0.84, 1) * s.print; if (hem > 0.002) g.with({ scale: 10 }, () => print(g, look, { w: 360, h: 240, border: 11 * hem, lift: hem }));
      g.with({ alpha: phase(s.pic, 0.37, 0.45) }, () => grainy(g, S, s, env.tall)); if (hem > 0.002) g.rect(-1800, -1200, 3600, 2400, { stroke: look.edge, width: 1.2, alpha: hem });
      // a frame stays around the cells that were towers
      const mark = phase(s.pic, 0.42, 0.52) * (1 - phase(s.print, 0, 0.5)); if (mark > 0.002) g.rect(PC[0] - 72, PC[1] - 48, 144, 96, { stroke: look.edge, width: 5, alpha: 0.55 * mark }).rect(PC[0] - 72, PC[1] - 48, 144, 96, { stroke: look.paper, width: 2.4, alpha: mark });
    }
    if (s.dial > 0.002) speed(g, look, s.k, dialAt(env.tall), 1 - s.dial, env.tall);
  },
  notes: {
    answer: "Because light arrives in separate photons, and chance decides where each one lands. In the dark one cell of the sensor may catch 11 while its neighbor catches 1, so an even sky comes out speckled. Photographers call the specks noise. With hundreds of photons in every cell the same luck hardly shows, so more light means less noise.",
    meet: [
      ["Night mode", "A phone takes many short pictures in a row, lines them up and averages them. That gathers as many photons as one long exposure, without the blur of a shaky hand."],
      ["Pictures of galaxies", "Astronomers do the same for hours or even days. A hundred pictures averaged together have a tenth of the noise of one."],
      ["X-rays", "X-rays come in photons too. A lower dose is safer and grainier, so doctors use as few photons as will still show what they need to see."],
    ],
    number: ["100 \u2192 10", "Count 100 photons and chance shifts the number by about 10. The shift is the square root of the count, so four times the light makes a picture twice as smooth."],
    wrong: ["Turning up the ISO is what makes the grain.", "ISO brightens a picture that got too little light. The grain was already there in the counts."],
    about: { name: "Image noise", wiki: "https://en.wikipedia.org/wiki/Image_noise" }, see: ["statistics/standard-deviation", "photography/photosite", "photography/exposure-triangle", "statistics/sampling"],
  },
};

/** Twelve by eight cells of plain sky: photons fall on them, are counted, and stack into towers. */
function patch(g, w, look, s, t, seen) {
  const show = phase(s.near, 0.25, 0.6), m = mean(s.k), deep = mix(mix(look.sea, look.dusk, 0.3), look.edge, 0.4), lx = (c) => -PW / 2 + c * C, ly = (r) => PH / 2 - r * C, order = (c, r) => w.depth([lx(c + 0.5), ly(r + 0.5), 0]); if (show < 0.004) return;
  w.paint([0, 0, 0], () => g.with({ alpha: show }, () => {
    const q = (x, y, z) => w.p([x, y, z]), x0 = lx(0), y0 = ly(NY), T = 9;
    // the slab the cells sit on
    const box = [[x0, y0], [-x0, y0], [-x0, -y0], [x0, -y0]].map(([x, y]) => [x * 1.03, y * 1.045]), up = box.map(([x, y]) => q(x, y, 0)), dn = box.map(([x, y]) => q(x, y, -T));
    if (s.pitch < 89) { g.shadow([0, 26], 190, 105, 0.5); [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([i, j]) => { const n = [box[j][1] - box[i][1], box[i][0] - box[j][0], 0]; if (w.faces(n)) g.poly([up[i], up[j], dn[j], dn[i]], { fill: shade(look.silver, i === 0 ? -0.58 : -0.7), stroke: look.edge, width: 1.2 }); }); }
    g.poly(up, { fill: shade(look.silver, -0.5), stroke: look.edge, width: 1.4 }).poly([[x0, y0], [-x0, y0], [-x0, -y0], [x0, -y0]].map(([x, y]) => q(x, y, 0)), { fill: look.edge });
    const list = range(NX * NY, (i) => [i % NX, Math.floor(i / NX), i]).sort((p, o) => order(o[0], o[1]) - order(p[0], p[1]));
    const pad = 0.9, right = w.faces([1, 0, 0]), dot = 1.55;
    for (const [c, r, i] of list) {
      const share = few(m, LUCK[i]) / m, late = 0.35 * ((c + NY - r) / (NX + NY)), up1 = phase(s.rise, late, late + 0.65), h = share * H * up1, xa = lx(c) + pad, xb = lx(c + 1) - pad, ya = ly(r + 1) + pad, yb = ly(r) - pad, tone = mix(deep, look.light, clamp(share / 1.6) ** 1.05), col = seen(i, mix(mix(look.sea, look.edge, 0.52), tone, up1));
      const top = [q(xa, ya, h), q(xb, ya, h), q(xb, yb, h), q(xa, yb, h)];
      if (h > 0.2) { const side = right ? [q(xb, ya, 0), q(xb, yb, 0), top[2], top[1]] : [q(xa, yb, 0), q(xa, ya, 0), top[0], top[3]]; g.poly(side, { fill: g.linear(top[1], q(xb, ya, 0), [[0, shade(col, right ? -0.5 : -0.12)], [1, shade(col, right ? -0.72 : -0.5)]]), stroke: look.edge, width: 0.9 }).poly([q(xa, ya, 0), q(xb, ya, 0), top[1], top[0]], { fill: g.linear(top[0], q(xa, ya, 0), [[0, shade(col, right ? -0.14 : -0.42)], [1, shade(col, right ? -0.5 : -0.72)]]), stroke: look.edge, width: 0.9 }); }
      g.poly(top, { fill: col, stroke: h > 0.2 ? shade(col, 0.3) : look.edge, width: 0.9 });
      const keep = 1 - phase(s.rise, 0.05, 0.3); if (keep > 0.01) {
        for (let k = 0; k < SIX[i]; k++) { const go = clamp((s.fill * 1.06 - hash(i * 20 + k, 66)) / 0.05); if (go <= 0) continue; const [dx, dy] = LIE[i][k], p = q(lx(c) + dx, ly(r) - dy, (1 - go) * 40); g.circle(p, dot * 2.1, { fill: look.light, alpha: 0.16 * go * keep }).circle(p, dot, { fill: mix(look.light, look.paper, 0.35), alpha: go * keep }); }
        if (s.nums > 0.004) { const me = i === LOW || i === HIGH; g.type(String(SIX[i]), q(lx(c) + C - 2.4, ly(r) - C + 2.2, 0), 7, { font: "Libre Franklin, Arial, sans-serif", weight: 600, anchor: "end", base: "alphabetic", fill: me ? look.paper : look.soft, alpha: phase(s.nums, 0.4, 1) * keep }); }
      }
    }
    if (s.nums > 0.004) [HIGH, LOW].forEach((i, n) => { const c = i % NX, r = Math.floor(i / NX), u = phase(s.nums, 0.55 + n * 0.15, 0.85 + n * 0.15); g.poly([q(lx(c), ly(r), 0), q(lx(c + 1), ly(r), 0), q(lx(c + 1), ly(r + 1), 0), q(lx(c), ly(r + 1), 0)], { stroke: look.leather, thick: 1.5, alpha: u, join: "round" }); });
    // photons on their way down
    if (s.rain > 0.004) g.with({ blend: "screen" }, () => { for (let k = 0; k < 46; k++) { const x = lerp(x0, -x0, hash(k, 81)) * 0.97, y = lerp(y0, -y0, hash(k, 82)) * 0.97, u = (hash(k, 83) + t * (0.32 + 0.1 * hash(k, 84))) % 1, z = 250 * (1 - u), al = s.rain * Math.min(1, u * 5) * clamp((1 - u) * 30), p = q(x, y, z), e = q(x, y, z + 34 * Math.min(1, u * 4)); g.line([p, e], { stroke: g.linear(p, e, [[0, alpha(look.light, al)], [1, alpha(look.light, 0)]]), thick: 1.3, cap: "round" }).circle(p, dot, { fill: look.paper, alpha: al }); if (z < 26) g.ellipse(q(x, y, 0), (26 - z) * 0.34, (26 - z) * 0.24, { stroke: look.light, width: 1.2, alpha: al * (z / 26) }); } });
  }));
}

/** The speed dial on top of the camera, turned under a red mark. */
function speed(g, look, k, [x, y], off, tall) {
  g.with({ at: [x + off * (tall ? 4900 : 2200), y], scale: tall ? BIG : 1 }, () => {
    const idx = slot(k), near = Math.round(idx), turn = (-(idx - near) / 11) * TAU; g.shadow([50, 90], RD * 1.16, RD * 1.13, 0.8).circle([0, 0], RD * 1.03, { fill: g.linear([-RD, -RD], [RD, RD], [[0, shade(look.silver, 0.3)], [0.4, shade(look.silver, -0.2)], [0.65, shade(look.silver, -0.52)], [1, shade(look.silver, -0.12)]]), stroke: look.edge, width: 1.6 });
    g.line(range(110, (i) => { const a = (i / 110) * TAU - (idx / 11) * TAU; return [polar(RD * 0.94, a), polar(RD * 1.025, a)]; }), { stroke: look.edge, width: 1.2, alpha: 0.7 }); g.with({ rot: turn }, () => face(g, look, RD, near));
    g.poly([[0, -RD * 1.07], [-RD * 0.075, -RD * 1.2], [RD * 0.075, -RD * 1.2]], { fill: look.leather, stroke: look.edge, width: 1.2 });
  });
}
/** The field's speed dial, its numbers set a little smaller and nearer the rim so that 250, 500 and 1000 keep apart. */
function face(g, look, r, at) {
  g.circle([0, 0], r * 0.93, { fill: g.radial([0, 0], r, [[0, shade(look.silver, 0.12)], [1, shade(look.silver, -0.16)]], [-r * 0.4, -r * 0.4]), stroke: shade(look.silver, -0.5), width: 0.7 }).circle([0, 0], r * 0.34, { stroke: shade(look.silver, -0.4), width: 0.8 });
  SPEEDS.forEach((v, i) => { const a = ((i - at) / SPEEDS.length) * TAU - Math.PI / 2; g.type(String(v), polar(r * 0.73, a), r * (v > 999 ? 0.138 : v > 99 ? 0.168 : 0.22), { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: i === at ? shade(look.leather, -0.12) : look.edge, rot: a + Math.PI / 2 }); });
}
