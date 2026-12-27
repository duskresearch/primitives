import { clamp, lerp, mod, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { dial, dialGrip, eye, lch, linear } from "./parts.mjs";

// Every color a screen can show, sorted: hue is the way around, chroma the way out from the middle, lightness the way up (OKLCH).
const HIGH = 440, STEP = 36, RISE = 0.1, TURN = 15, CHROMA = 0.04, R = (c) => (c / CHROMA) * STEP;
const fits = (L, C, h) => { const a = C * Math.cos(rad(h)), b = C * Math.sin(rad(h)), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].every((v) => v > -Math.min(0.002, 0.02 * L ** 3) && v < 1.002); };
const most = (L, h) => { let a = 0, b = 0.4; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (fits(L, m, h)) a = m; else b = m; } return a; };
const HUES = 360 / TURN, LAYERS = 10, BLOCKS = range(HUES, (i) => range(LAYERS, (l) => { let k = 0; while (fits((l + 0.5) * RISE, (k + 1) * CHROMA, i * TURN)) k++; return k; })), has = (i, l, k) => l >= 0 && l < LAYERS && k <= BLOCKS[mod(i, HUES)][l];
const COLORS = range(HUES, (i) => range(LAYERS, (l) => range(BLOCKS[i][l] + 1, (k) => lch((l + 0.5) * RISE, k * CHROMA, i * TURN))));

const SPOTS = [["h", -128, (v) => mod(v, 360.001) / 360, "HUE"], ["c", 0, (v) => v / 0.32, "CHROMA"], ["L", 128, (v) => v, "LIGHTNESS"]], KNOB = 42;
const view = (s, g) => space(g ?? { look: {} }, { yaw: 0, pitch: s.pitch }), now = (s) => { const c = Math.min(s.c, most(clamp(s.L, 0.001, 0.999), s.h)); return { c, color: lch(s.L, c, s.h) }; };
const HUE = [[15, "pink"], [35, "red"], [85, "orange"], [118, "yellow"], [165, "green"], [225, "blue-green"], [290, "blue"], [318, "purple"], [345, "magenta"], [361, "pink"]];
const TELL = { h: (s) => `${Math.round(s.h)} degrees, ${HUE.find((a) => s.h < a[0])[1]}`, c: (s) => { const { c } = now(s); return s.c > c + 0.002 ? "The flag has stopped at the edge" : c < 0.01 ? "Gray" : `${Math.round((c / 0.32) * 100)} percent`; }, L: (s) => `${Math.round(s.L * 100)} percent of the way from black to white` };
const knob = (key, min, max, label) => { const q = SPOTS.find((a) => a[0] === key); return { key, from: 7, min, max, label, value: TELL[key], at: (s) => dialGrip(view(s), { at: [q[1], -s.away, 0], r: KNOB, value: q[2](s[key]) }) }; };

export default {
  ask: "Why does it take three numbers to describe one color?",
  // lo, hi: the layers shown. near, far: how much color, from the middle outward. from, sweep: which hues. spin: how the solid is turned
  opening: { pitch: 25, spin: 110, lo: 0, hi: 1, near: 0, far: 0.34, from: 337.5, sweep: 360, away: 335, h: 30, c: 0.12, L: 0.75, flag: 0, eye: 0 },
  frame: [-330, -420, 660, 640], tall: [-300, -430, 600, 680],
  title: { set: {}, frame: [-290, -452, 580, 640], tall: [-262, -440, 524, 640], room: [0.4, 0.05, 1, 1] },
  beats: [
    { say: "Turn the first dial and the color travels around a ring, from red through yellow, green, blue and purple to pink. This is hue.", at: "l", set: { pitch: 50, lo: 0.7, hi: 0.8, near: 0.1, far: 0.14, away: 272, h: 345, flag: 1 }, frame: [-205, -170, 410, 450], tall: [-198, -180, 396, 460] },
    { say: "Turn the second and it slides to the middle. The color drains away until only gray is left. This is chroma, how far a color is from gray.", at: "r", set: { pitch: 50, spin: 65, lo: 0.7, hi: 0.8, near: 0, far: 0.14, away: 272, h: 345, c: 0.012, flag: 1 }, frame: [-64, -146, 270, 396], tall: [-112, -172, 224, 450] },
    { say: "The third dial, lightness, lifts the color from black toward white.", at: "r", set: { pitch: 22, spin: -15, far: 0.34, sweep: 15, away: 318, h: 345, c: 0.05, L: 0.9, flag: 1 }, frame: [-205, -492, 460, 632], tall: [-178, -500, 440, 660] },
    { say: "Put every step together,\nand all the colors\nof a screen make\none lumpy solid.", at: "tr", size: "l", set: { pitch: 31, spin: 30, h: 345, c: 0.16, L: 0.65 }, frame: [-262, -452, 524, 470], tall: [-250, -452, 500, 600], room: [0, 0.03, 0.64, 1] },
    { say: "Cut it open and the lumps make sense. Each hue is strongest at its own height: yellow near the top, blue less than halfway up.", at: "l", set: { pitch: 7, spin: -82.5, from: 262.5, sweep: 210, away: 520, h: 345, c: 0.16, L: 0.65 }, frame: [-200, -440, 480, 330], tall: [-192, -462, 420, 640] },
    { say: "Your eye catches light with three kinds of cell, called cones, and each sends its own amount to the brain. Two dials can't set three amounts. Three can.", at: "tl", set: { pitch: 30, spin: -150, from: 262.5, hi: 0.72, away: 480, h: 55, c: 0.17, L: 0.72, flag: 1, eye: 1 }, frame: [-470, -405, 560, 285], tall: [-368, -410, 330, 520] },
  ],
  play: { say: "Turn chroma up until the flag stops at the edge. Then find the hue that lets it go farthest out.", at: "l", set: { pitch: 40, spin: -250, from: 262.5, sweep: 360, hi: 0.72, away: 335, h: 40, c: 0.14, L: 0.72, flag: 1, eye: 0 }, frame: [-275, -440, 550, 700], tall: [-255, -440, 510, 700] },
  handles: [knob("h", 0, 360, "Hue, in degrees around the ring"), knob("c", 0, 0.32, "Chroma, from gray to full color"), knob("L", 0.03, 1, "Lightness, from black to white")],
  strip: [0, 1, 3, 5],
  draw(g, s, env) {
    const { look } = env, w = view(s, g), { c, color } = now(s), high = env.hands ? s.L : s.hi, base = s.lo * HIGH;
    // a cream turntable with the hues marked around its rim
    w.shadow([10, -10, -16], 218, 218, 0.45);
    w.cylinder({ at: [0, 0, -16], r: 196, h: 16, color: look.cream, layer: -2, rim: 0.02 });
    w.paint([0, 0, 0], () => { for (let i = 0; i < 72; i++) { const u = rad(i * 5 - s.spin), big = i % 3 === 0; g.line([w.p([184 * Math.cos(u), 184 * Math.sin(u), 0]), w.p([(big ? 166 : 176) * Math.cos(u), (big ? 166 : 176) * Math.sin(u), 0])], { stroke: big ? lch(0.62, 0.15, i * 5) : look.soft, width: big ? 3 : 1 }); } }, { layer: -1 });
    w.paint([0, 0, 0], () => solid(g, w, { ...s, hi: high, base }), { layer: 0 });
    for (const [key, x, v, name] of SPOTS) {
      dial(w, look, { at: [x, -s.away, 0], r: KNOB, value: clamp(v(s[key])), face: color });
      w.decal([x, -s.away - KNOB * 1.62, 0], [1, 0, 0], [0, -1, 0], () => g.type(name, [0, 0], 12.5, { anchor: "middle", fill: look.ink, track: 1.2, weight: 600, alpha: phase(s.pitch, 34, 39) }), { layer: 0.2 });
    }
    // the flag marks where the color of the three dials sits
    if (s.flag > 0.02) { const u = rad(s.h - s.spin), up = 1000 * (1 - s.flag) ** 2, z = lerp(clamp(s.L, s.lo, high), high, clamp(s.lo / 0.7)) * HIGH - base, foot = w.p([R(c) * Math.cos(u), R(c) * Math.sin(u), z + up]);
      if (s.eye > 0.8) w.paint([0, 0, 0], () => ray(g, look, s, w, c, color), { layer: 4 });
      w.paint([0, 0, 0], () => flag(g, look, foot, color), { layer: 5 }); }
    w.done();
    if (s.eye > 0.01) look3(g, look, s, w, c, color);
  },
  notes: {
    answer: "The eye catches light with three kinds of cone, so every color reaches the brain as three amounts. That is why three numbers can name any color, and two leave something out. A handy choice of three is hue, which color it is, chroma, how far it is from gray, and lightness, how close to white or black.",
    meet: [
      ["Color pickers", "Most drawing apps have three sliders like these. In HSL and HSB, saturation takes the place of chroma, and every hue can reach 100 percent."],
      ["Old color televisions", "The knobs marked tint, color and brightness changed roughly the same three things."],
      ["Munsell's color tree", "In 1905 the painter Albert Munsell published a system that sorts paint chips by hue, value and chroma. Soil scientists still match dirt to his charts."],
      ["Traffic lights", "Red and green differ in hue. Many people can't tell those hues apart, so it helps that the red lamp keeps to its own place."],
    ],
    number: ["256³", "Settings on an ordinary screen: 256 steps each of red, green and blue light, which is about 16.8 million."],
    wrong: ["The rainbow has every color in it.", "A rainbow turns only the hue dial, and not all the way around: it has no magenta. Pink, brown, gray, black and white need the other two."],
    about: { name: "Oklab color space", wiki: "https://en.wikipedia.org/wiki/Oklab_color_space" }, see: ["color/additive-color", "color/metamers", "color/complementary-colors"],
  },
};

// The flag's light goes into the eye, and three signals come out at the back, each as thick as its kind of cone is awake
const LMS = [[0.314, 0.6395, 0.0465], [0.1554, 0.7579, 0.0867], [0.0178, 0.1094, 0.8728]];
const lookAt = (s, w, c) => { const u = rad(s.h - s.spin), foot = w.p([R(c) * Math.cos(u), R(c) * Math.sin(u), s.L * HIGH]); return { foot, y: foot[1] - 75, x: lerp(-1100, foot[0] - 128, s.eye) }; };
// from behind the card to the pupil
function ray(g, look, s, w, c, color) {
  const { foot, y, x } = lookAt(s, w, c), k = clamp((s.eye - 0.8) / 0.2), a = foot[0] + 20, b = lerp(a, x - 4, k), half = lerp(24, 8, k); g.poly([[a, y - 24], [a, y + 24], [b, y + half], [b, y - half]], { fill: g.linear([a, y], [a - 130, y], [[0, shade(color, 0.1)], [1, shade(color, 0.42)]]), alpha: 0.9 });
}
function look3(g, look, s, w, c, color) {
  const { y, x } = lookAt(s, w, c), r = 58, rgb = linear(color), far = Math.min(x - 900, g.env.view[0] - 20);
  LMS.forEach((row, k) => { const t = 34 * (row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]) , col = [look.red, look.green, look.blue][k], Y = y + 8 + (k - 1) * 30, pts = [...range(16, (i) => { const q = i / 15, e = q * q * (3 - 2 * q); return [x - r * 1.3 - q * 120, lerp(y + 8 + (k - 1) * 13, Y, e)]; }), [far, Y]];
    g.line(pts, { stroke: look.edge, thick: t + 2.4 * g.px }).line(pts, { stroke: col, thick: t }).line(pts.map((p) => [p[0], p[1] - t * 0.24]), { stroke: shade(col, 0.45), thick: t * 0.18, alpha: 0.8 }); });
  eye(g, look, { at: [x, y], r, face: 1 });
}

function flag(g, look, p, color) {
  const top = [p[0], p[1] - 104], card = [top[0], top[1], 84, 58];
  g.ellipse([p[0] + 3, p[1] + 1], 9, 4, { fill: look.shadow, alpha: 0.4 }).line([p, [top[0], top[1] - 4]], { stroke: look.edge, thick: 5 }).line([p, [top[0], top[1] - 4]], { stroke: shade(look.steel, 0.25), thick: 2.6 });
  g.rect(card[0] + 3, card[1] + 4, card[2], card[3], { fill: look.shadow, alpha: 0.28, r: 2 }).rect(...card, { fill: look.cream, stroke: look.edge, width: 1.2, r: 2 }).rect(card[0] + 5, card[1] + 5, card[2] - 10, card[3] - 10, { fill: color, stroke: look.edge, width: 0.8 });
  g.circle([top[0], top[1] - 5], 5, { fill: look.steel, stroke: look.edge, width: 1.1 }).circle([top[0] - 1.5, top[1] - 6.5], 1.5, { fill: shade(look.steel, 0.8) });
}

// The solid is built of blocks, one for each step of the three dials. Only the sides that show are drawn, layer by layer from the bottom, farthest first.
function solid(g, w, s) {
  const faces = [], whole = s.sweep > 359.9, r0 = R(s.near), r1 = R(s.far), up = [0, 0, 1], P = (r, u, z) => [r * Math.cos(u), r * Math.sin(u), z];
  let layer = 0; const put = (pts, normal, color, tone, line = true) => { const m = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]); faces.push({ o: layer + (normal === up ? 0.5 : 0), d: w.depth(m), pts: pts.map((p) => w.p(p)), color: tone ? shade(color, tone) : color, line }); };
  const lit = (n) => -0.05 - 0.15 * clamp(0.5 + 0.65 * n[0] - 0.25 * n[1]);
  for (let i = Math.floor(s.from / TURN + 0.5); (i - 0.5) * TURN < s.from + s.sweep - 1e-6 && (!whole || i < Math.floor(s.from / TURN + 0.5) + HUES); i++) {
    const h0 = whole ? (i - 0.5) * TURN : Math.max(s.from, (i - 0.5) * TURN), h1 = whole ? (i + 0.5) * TURN : Math.min(s.from + s.sweep, (i + 0.5) * TURN), q = mod(i, HUES); if (h1 - h0 < 1e-6) continue;
    const u0 = rad(h0 - s.spin), u1 = rad(h1 - s.spin), um = (u0 + u1) / 2, first = !whole && h0 === s.from, last = !whole && h1 >= s.from + s.sweep - 1e-9;
    const nOut = [Math.cos(um), Math.sin(um), 0], n0 = [Math.sin(u0), -Math.cos(u0), 0], n1 = [-Math.sin(u1), Math.cos(u1), 0], see = { out: w.faces(nOut), in: w.faces(nOut.map((v) => -v)), a: w.faces(n0), b: w.faces(n1), top: w.faces(up) };
    // a sector that is still opening or closing takes the outline of the one beside it, so nothing jumps
    const f = (h1 - h0) / TURN, beside = f > 0.999 || (first && last) ? null : mod(last ? i - 1 : i + 1, HUES);
    for (let l = 0; l < LAYERS; l++) {
      const zA = Math.max(s.lo, l * RISE), zB = Math.min(s.hi, (l + 1) * RISE); if (zB - zA < 1e-4) continue;
      const cutTop = s.hi < (l + 1) * RISE - 1e-6, a = zA * HIGH - s.base, b = zB * HIGH - s.base;
      layer = l; const own = BLOCKS[q][l], next = beside == null ? own : BLOCKS[beside][l], end = Math.max(own, next), reach = (lerp(next, own, beside == null ? 1 : f) + 0.5) * STEP;
      for (let k = 0; k <= end; k++) {
        const ra = Math.max(r0, k ? (k - 0.5) * STEP : 0), rb = Math.min(r1, reach, (k + 0.5) * STEP); if (rb - ra < 0.01) continue;
        const color = COLORS[q][l][k] ?? lch((l + 0.5) * RISE, k * CHROMA, q * TURN), arc = (r, z) => (r < 1 ? [P(0, 0, z)] : [P(r, u0, z), P(r, um, z), P(r, u1, z)]), line = k > 0;
        if (see.top && (beside != null || cutTop || zB >= s.hi - 1e-6 || !has(q, l + 1, k))) put([...arc(rb, b), ...arc(ra, b).reverse()], up, cutTop ? lch(s.hi, k * CHROMA, q * TURN) : color, 0, line);
        if (see.out && (rb < (k + 0.5) * STEP - 1e-6 || rb >= r1 - 1e-6 || k === end)) put([P(rb, u0, a), P(rb, um, a), P(rb, u1, a), P(rb, u1, b), P(rb, um, b), P(rb, u0, b)], nOut, color, lit(nOut), line);
        if (see.in && ra > 1 && ra <= r0 + 1e-6) put([P(ra, u0, a), P(ra, um, a), P(ra, u1, a), P(ra, u1, b), P(ra, um, b), P(ra, u0, b)], nOut, lch((l + 0.5) * RISE, Math.min(s.near, BLOCKS[q][l] * CHROMA), q * TURN), lit(nOut.map((v) => -v)), line);
        if (see.a && (first || !has(q - 1, l, k))) put([P(ra, u0, a), P(rb, u0, a), P(rb, u0, b), P(ra, u0, b)], n0, first ? lch((l + 0.5) * RISE, k * CHROMA, h0) : color, first ? 0 : lit(n0), line);
        if (see.b && (last || !has(q + 1, l, k))) put([P(ra, u1, a), P(rb, u1, a), P(rb, u1, b), P(ra, u1, b)], n1, last ? lch((l + 0.5) * RISE, k * CHROMA, h1) : color, last ? 0 : lit(n1), line);
      }
    }
  }
  faces.sort((a, b) => a.o - b.o || b.d - a.d);
  for (const f of faces) g.poly(f.pts, { fill: f.color, stroke: f.line ? shade(f.color, -0.42) : f.color, width: 0.8, join: "round" });
}
