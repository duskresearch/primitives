// Two socks dyed with different dyes. Under a cool white light they fill the eye's three kinds of cone to the same height, so they are one color. A warm bulb feeds the dyes a different light, and they part.
import { clamp, hash, lerp, phase, polar, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade, alpha, wavelength } from "../../engine/color.mjs";
import look from "./look.mjs";
import { CONE, NM, daylight, lamp, planck, seen, spectrumOf } from "./parts.mjs";

// ---- The two dyes: what each sends back at every wavelength. They share a teal, and one adds what the other leaves out. The nine numbers were solved so that
// all three kinds of cone answer the same to both in daylight, and then pushed as far as a dye could go, to make the clash easy to see.
const SPLIT = [0.21, 0.125, -0.298, -0.324, 0.315, 0.077, -0.182, -0.101, -0.141], bell = (n, m, w) => Math.exp(-0.5 * ((n - m) / w) ** 2);
const DYE = [1, -1].map((k) => spectrumOf((n) => Math.max(0.03, 0.22 + 0.25 * bell(n, 500, 55) + k * SPLIT.reduce((sum, c, j) => sum + c * bell(n, 415 + 33 * j, 19), 0))));
const SHOP = daylight, BULB = planck(2700), WHITE = spectrumOf(() => 0.93), KINDS = ["short", "middle", "long"];
const SUM = KINDS.map((k) => SHOP.reduce((a, v, i) => a + v * CONE[k][i], 0));
const lightAt = (home) => SHOP.map((v, i) => lerp(v, BULB[i], home));
const memo = new Map(), tone = (S, id, home) => { const key = id + Math.round(home * 40); if (!memo.has(key)) memo.set(key, seen(S, { light: lightAt(Math.round(home * 40) / 40), adapt: 0.8 })); return memo.get(key); };

// ---- A sock, as a strip of knitting that follows a bent line from cuff to toe. u runs across it, v along it.
const LEG = 336, BEND = 84, SOLE = 128, LONG = LEG + BEND * (Math.PI / 2) + SOLE, WIDE = 62;
function spine(v) { if (v < LEG) return [[0, v], [0, 1]]; if (v < LEG + BEND * (Math.PI / 2)) { const a = (v - LEG) / BEND; return [[BEND - BEND * Math.cos(a), LEG + BEND * Math.sin(a)], [Math.sin(a), Math.cos(a)]]; } const r = v - LEG - BEND * (Math.PI / 2); return [[BEND + r, LEG + BEND], [1, 0]]; }
const HEEL = LEG + BEND * 0.8, wide = (v, u) => { const toe = clamp((v - (LONG - 62)) / 62), k = 1 - 0.07 * smooth((v - LEG) / 160) - 0.05 * bell(v, 210, 90); return WIDE * k * Math.sqrt(Math.max(0, 1 - toe ** 2.3)) + (u > 0 ? 25 * bell(v, HEEL, 40) * u : 0); };
/** u = 1 is the back of the leg, the heel and the sole. */
const knit = (u, v) => { const [[x, y], [dx, dy]] = spine(clamp(v, 0, LONG)), w = wide(v, u) * u; return [x - dy * w, y + dx * w]; };
const down = (t) => LONG * (1 - (1 - t) ** 1.9), OUTLINE = [...range(110, (i) => knit(1, down(i / 109))), ...range(110, (i) => knit(-1, down(1 - i / 109)))];
// the heel and the toe are knitted in white yarn
const TOES = LONG - 62, HEELS = (u) => 66 * Math.max(0, u - 0.04) ** 0.72, near = (u, v) => v > TOES - 14 || (u > -0.1 && Math.abs(v - HEEL) < HEELS(u + 0.1) + 14);
const WHITES = [[...range(21, (i) => knit(-1 + i / 10, TOES)), ...range(60, (i) => knit(1, down(lerp(1 - (1 - TOES / LONG) ** (1 / 1.9), 1, i / 59)))), ...range(60, (i) => knit(-1, down(lerp(1, 1 - (1 - TOES / LONG) ** (1 / 1.9), i / 59))))], [...range(41, (i) => { const u = lerp(1, 0.04, i / 40); return knit(u, HEEL - HEELS(u)); }), ...range(41, (i) => { const u = lerp(0.04, 1, i / 40); return knit(u, HEEL + HEELS(u)); }), ...range(20, (i) => knit(1.05, HEEL + HEELS(1) * (1 - i / 9.5)))]];
const COLS = 13, ROW = 9.6, CUFF = 62;
const STITCH = [[], []];
range(Math.floor((LONG - CUFF) / ROW), (r) => range(COLS, (c) => { const v = CUFF + (r + 0.5) * ROW, u = ((c + 0.5) / COLS) * 2 - 1, h = 1 / COLS, white = near(u, v); for (const s of [-1, 1]) for (const k of white ? [0, 1] : [0]) STITCH[k].push([knit(u + s * h * 0.8, v - ROW * 0.52), knit(u + s * h * 0.42, v + ROW * 0.12), knit(u + s * h * 0.1, v + ROW * 0.62)]); }));
const RIBS = range(15, (i) => range(9, (j) => knit((i / 14) * 2 - 1, (j / 8) * CUFF)));
const SX = 80, SY = -300; // the socks hang either side of the middle
/** One sock in a certain light. side -1 has its toe to the left. */
function sock(g, look, side, home) {
  const c = tone(DYE[side < 0 ? 0 : 1], side < 0 ? "a" : "b", home), w = tone(WHITE, "w", home), dark = (col, k) => shade(col, k);
  g.with({ at: [side * SX, SY], scale: [side, 1] }, () => {
    g.poly(OUTLINE, { fill: dark(c, -0.36) });
    g.with({ clip: OUTLINE }, () => {
      g.line(STITCH[0], { stroke: c, thick: 3.75, cap: "round", join: "round" }); for (const p of WHITES) { g.poly(p, { fill: dark(w, -0.26) }); g.with({ clip: p }, () => g.line(STITCH[1], { stroke: w, thick: 3.75, cap: "round", join: "round" })); g.poly(p, { stroke: look.edge, width: 1, alpha: 0.55 }); }
      g.poly([...range(12, (i) => knit(1, (i / 11) * CUFF)), ...range(12, (i) => knit(-1, (1 - i / 11) * CUFF))], { fill: w }).line(RIBS, { stroke: dark(w, -0.34), thick: 2.4 }).line(RIBS.map((l) => l.map(([x, y]) => [x + 3.6, y])), { stroke: dark(w, 0.5), thick: 1.6, alpha: 0.7 });
      g.line(range(9, (i) => knit((i / 4) - 1, CUFF)), { stroke: look.edge, thick: 1.6, alpha: 0.55 });
      // round it: the side away from the light is darker
      const far = side < 0 ? 1 : -1; for (const [k, a] of [[17, 0.07], [10, 0.08], [5, 0.1]]) g.line(range(80, (i) => knit(far, (i / 79) * LONG)), { stroke: look.shadow, thick: k * 2, alpha: a, cap: "butt" });
      g.line(range(80, (i) => knit(-1, (i / 79) * LONG)), { stroke: look.shadow, thick: 8, alpha: 0.09 });
    });
    g.poly(OUTLINE, { stroke: look.edge, width: 1.5 });
  });
}
const ROPE = (x) => SY - 9 + 13 * Math.cos(x / 520) - 13;
function line(g, look) {
  g.cord(range(61, (i) => { const x = lerp(-1500, 1500, i / 60); return [x, ROPE(x)]; }), 6, mix(look.steel, look.wood, 0.3), { twist: 9, outline: look.edge });
  for (const x of [-116, -48, 48, 116]) g.with({ at: [x, SY + 2], rot: 0.05 * Math.sin(x) }, () => { for (const k of [-1, 1]) g.poly([[k * 0.6, -34], [k * 9, -36], [k * 8, 0], [k * 5.5, 25], [k * 1, 23]], { fill: mix(look.wood, look.yellow, k < 0 ? 0.5 : 0.36), stroke: look.edge, width: 1.1 }); g.rect(-10, -11, 20, 5, { r: 2, fill: look.steel, stroke: look.edge, width: 1 }); });
}

// ---- The light from each sock, sorted into slats, and the glass tubes that stand for the three kinds of cone
// (m holds the sizes: a phone has the height for long tubes, a wide page for wide rows of slats).
const SIZE = { wide: { cx: [-415, 35], cw: 380, base: 660, high: 380, floor: 1300, unit: 520, up: 236, tw: 58, gap: 37, tubes: [-214, 0, 214] }, tall: { cx: [-338, 34], cw: 304, base: 690, high: 380, floor: 1320, unit: 970, up: 440, tw: 84, gap: 52, tubes: [-228, 0, 228] } };
SIZE.low = { ...SIZE.wide, high: 270, unit: 330, up: 150 }; // a phone on its side
const IDS = range(31, (i) => i + 2); // slats from 400 to 700 nanometers
const slat = (m, side, L, i) => { const h = DYE[side][i] * L[i] * m.high, w = m.cw / 31; return [m.cx[side] + (i - 2) * w, m.base - h, w, h]; };
const layer = (m, side, L, i, k) => (DYE[side][i] * L[i] * CONE[KINDS[k]][i] / SUM[k]) * m.unit;
function bar(g, look, x, y, w, h, nm, line = 1) { if (h < 0.12) return; const c = wavelength(nm); g.rect(x, y, w, h, { fill: c }); if (w < 20 || h > 3) g.rect(x, y, w * 0.24, h, { fill: shade(c, 0.3), alpha: 0.5 }); if (line) g.rect(x, y, w, h, { stroke: look.edge, width: 0.7, alpha: Math.min(1, h / (3 * g.px)) }); }
/** A small sock, to say whose tube this is. */
const tag = (g, look, side, at, k, home) => g.with({ at: [at[0] - (side ? 1 : -1) * 9 * k * 5, at[1]], scale: [(side ? 1 : -1) * k, k] }, () => { g.poly(OUTLINE, { fill: tone(DYE[side], side ? "b" : "a", home), stroke: look.edge, width: 1.1 }).poly(OUTLINE.filter((p) => p[1] <= CUFF), { fill: look.cream, stroke: look.edge, width: 1 }); });
function tube(g, look, m, x, FLOOR, back) {
  const TW = m.tw, l = x - TW / 2, top = FLOOR - m.up, shape = [[l, top], ...range(13, (i) => polar(10, Math.PI - (i / 12) * (Math.PI / 2), [l + 10, FLOOR - 2])), ...range(13, (i) => polar(10, Math.PI / 2 - (i / 12) * (Math.PI / 2), [l + TW - 10, FLOOR - 2])), [l + TW, top]];
  if (back) { g.shadow([x + 7, FLOOR + 8], TW * 0.8, 7, 0.5).poly(shape, { fill: mix(look.cream, look.steel, 0.16) }).ellipse([x, top], TW / 2, 6, { fill: mix(look.cream, look.steel, 0.3) }); return; }
  g.poly(shape, { fill: g.linear([l, 0], [l + TW, 0], [[0, alpha(look.edge, 0.34)], [0.07, alpha(look.edge, 0.05)], [0.3, alpha(look.cream, 0.02)], [0.8, alpha(look.edge, 0.02)], [1, alpha(look.edge, 0.3)]]) }).line(shape, { stroke: look.edge, width: 1.6 });
  g.line([[l + 9, top + 14], [l + 9, FLOOR - 16]], { stroke: look.cream, thick: 4.5, alpha: 0.75 }).line([[l + 15.5, top + 24], [l + 15.5, FLOOR - 90]], { stroke: look.cream, thick: 1.5, alpha: 0.6 });
  g.poly([range(41, (i) => [x + (TW / 2 + 3) * Math.cos((i / 40) * TAU), top + 7.5 * Math.sin((i / 40) * TAU)]), range(41, (i) => [x + (TW / 2 - 3) * Math.cos((-i / 40) * TAU), top + 5 * Math.sin((-i / 40) * TAU)])], { fill: mix(look.cream, look.steel, 0.35), stroke: look.edge, width: 1.1, rule: "evenodd" });
}
const cone = (s, k, low = 760) => { const r = 56 + k, w = r + (low - s.ly) * 0.73; return [[s.lx - r, s.ly], [s.lx + r, s.ly], [s.lx + w, low], [s.lx - w, low]]; };

/** How much of each sock the lamp lights, and the same in words. */
const share = (s) => [-1, 1].map((side) => { const l = OUTLINE.filter((_, i) => i % 9 === 0); return l.filter(([x, y]) => SY + y > s.ly && Math.abs(side * (SX + x) - s.lx) < 56 + (SY + y - s.ly) * 0.73).length / l.length; });
const told = (s) => { const [a, b] = share(s).map((v) => v > 0.5); return a && b ? "Warm light on both socks: the left one is green, the right one gray" : a ? "Warm light on the left sock: it is green, and the right one is still blue-green" : b ? "Warm light on the right sock: it is gray, and the left one is still blue-green" : "Most of the warm light misses the socks, and they match"; };
const WALL = mix(look.ground, mix(tone(WHITE, "w", 1), look.yellow, 0.1), 0.86); // the wall at home
const AWAY = { lx: 2600, ly: -300 }, ABOVE = { lx: 0, ly: -1700 };
export default {
  ask: "Two socks match in the shop. Why do they clash at home?",
  opening: { ...AWAY, bulb: 1, hang: 0, warm: 0, home: 0, drop: 0, sort: 0, middle: 0, others: 0, level: 0 },
  frame: [-330, -372, 660, 600], tall: [-310, -420, 620, 700],
  title: { set: { lx: 0, ly: -262 }, frame: [-320, -430, 640, 610], tall: [-290, -530, 580, 745], room: [0.475, 0, 1.13, 1.05] },
  beats: [
    { say: "Two socks with two different dyes match in the shop's cool light.", at: "l", set: {}, frame: [-150, -186, 300, 170], tall: [-92, -210, 184, 230], room: [0.36, -0.1, 1.04, 1.1] },
    { say: "Sort the light from each sock, violet to red. The left sock sends back mostly violet and green, the right blue-green, orange and red.", at: "tl", set: { sort: 1, bulb: 0 }, frame: [-425, 266, 850, 484], tall: [-345, -385, 690, 1160], room: [0.02, 0.1, 0.98, 1], tallRoom: [0, 0.24, 1, 0.985] },
    { say: "Your eye never gets that list. It has three kinds of cone cells, and each kind only adds up the light it catches. In the green cones, both socks fill the tube to the same line.", at: "r", set: { sort: 1, bulb: 0, middle: 1, level: 1 }, frame: [-128, 1030, 256, 350], tall: [-128, 838, 256, 562] },
    { say: "Three amounts are all the brain gets, and both socks send the same three.", size: "l", at: "tl", set: { sort: 1, bulb: 0, ...ABOVE, middle: 1, others: 1, level: 1 }, frame: [-320, 1030, 640, 350], tall: [-345, 352, 690, 1066], room: [0.04, 0.27, 0.96, 0.985], tallRoom: [0, 0.24, 1, 0.985] },
    { say: "Mixtures that match like this are called metamers. This match holds only in the shop's light. At home, a warm bulb gives far less blue light and much more red.", at: "tl", set: { sort: 1, ...ABOVE, hang: 1, middle: 1, others: 1, level: 1, home: 1 }, frame: [-425, 266, 850, 484], tall: [-345, -385, 690, 1160], room: [0.02, 0.1, 0.98, 1], tallRoom: [0, 0.24, 1, 0.985] },
    { say: "Each dye sends back its own share of the new light. Now the tubes don't come out even for any of the three kinds of cone.", at: "tr", flood: WALL, set: { sort: 1, ...ABOVE, hang: 1, warm: 1, middle: 1, others: 1, level: 1, home: 1 }, frame: [-320, 1030, 640, 350], tall: [-345, 352, 690, 1066], room: [0.04, 0.27, 0.96, 0.985], tallRoom: [0, 0.24, 1, 0.985] },
    { say: "Different amounts make different colors. The dyes are the same as they were in the shop. Only the light falling on them has changed.", at: "r", flood: WALL, set: { ...ABOVE, sort: 1, middle: 1, others: 1, level: 1, warm: 1, home: 1 }, frame: [-330, -372, 660, 600], tall: [-205, -440, 410, 640], tallRoom: [0, 0.075, 1, 0.815] },
  ],
  play: { say: "Carry the lamp around. Where its warm light falls, the socks are green and gray. Find a place where they match again.", at: "l", flood: look.ground, set: { lx: 60, ly: -330, warm: 0, drop: 1 }, frame: [-335, -500, 670, 720], tall: [-310, -735, 620, 960] },
  handles: [{ keys: ["lx", "ly"], min: -300, max: 300, ranges: { lx: [-300, 300], ly: [-470, 90] }, label: ["Where the lamp hangs, from left to right", "How low the lamp hangs"], from: 8, value: told, at: (s) => [s.lx, s.ly - 34], drag: ([x, y]) => ({ lx: clamp(x, -300, 300), ly: clamp(y + 34, -470, 90) }) }],
  thumb: 0, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look, tall } = env, [x0, y0, x1, y1] = env.view, size = tall ? SIZE.tall : (x1 - x0) / (y1 - y0) > 2 ? SIZE.low : SIZE.wide, m = { ...size, base: size.base + 700 * s.drop, floor: size.floor + 700 * s.drop }, lit = phase(s.bulb, 0.5, 1), home = phase(s.home, 0.5, 1), L = lightAt(home), warm = tone(WHITE, "w", 1);
    const at = { lx: lerp(s.lx, tall ? 0 : 92, s.hang), ly: lerp(s.ly, tall ? -262 : 300, s.hang) }, low = Math.max(760, y1 + 80); // where the lamp is
    g.flood(mix(look.ground, WALL, s.warm));
    // ---- the wall in the lamp's light
    const socks = y0 < (tall ? 230 : 176), lampOn = at.lx < 1600 && at.ly < y1 && s.bulb > 0;
    if (lampOn && lit > 0 && s.warm < 1) range(4, (i) => g.poly(cone(at, 9 - i * 6, low), { fill: g.radial([at.lx, at.ly], 1000 + Math.max(0, -300 - at.ly), [[0, mix(warm, look.yellow, 0.42)], [0.3, mix(warm, look.yellow, 0.2)], [1, mix(warm, look.yellow, 0.1)]]), alpha: [0.2, 0.28, 0.4, 0.6][i] * lit * (1 - s.warm) }));
    // ---- the light sorted into slats. They come out from behind the feet
    if (s.sort > 0 && y1 > 250) {
      const on = [phase(s.sort, 0.55, 0.95)], fall = phase(s.sort, 0.3, 0.9);
      for (const side of [0, 1]) {
        g.line([[m.cx[side] - 6, m.base], [lerp(m.cx[side] - 6, m.cx[side] + m.cw + 6, on[0]), m.base]], { stroke: look.edge, width: on[0] > 0 ? 1.5 : 0 });
        tag(g, look, side, [lerp((side ? 1 : -1) * 190, m.cx[side] + m.cw / 2, fall), lerp(90, m.base + 15, fall)], 0.115, home);
        IDS.forEach((i, n) => { const [x, y, w, h] = slat(m, side, L, i), u = phase(s.sort, 0.02 * n * 0.9, 0.42 + 0.02 * n * 0.9), from = [(side ? 1 : -1) * 205 + (n - 15) * 3, 172], hh = h * lerp(0.3, 1, smooth(u / 0.7)); bar(g, look, lerp(from[0], x + w * 0.06, u), lerp(from[1], y + h, smooth(u)) - hh, w * 0.88, hh, NM[i]); });
      }
    }
    // ---- the socks, once in each light
    if (socks) {
      for (const side of [-1, 1]) for (const k of [10, 15]) g.with({ at: [k, k * 1.1] }, () => g.with({ at: [side * SX, SY], scale: [side, 1] }, () => g.poly(OUTLINE, { fill: look.shadow, alpha: 0.075 })));
      for (const side of [-1, 1]) sock(g, look, side, 0);
      if (lampOn && lit > 0) g.with({ clip: cone(at, 0, low), alpha: lit }, () => { for (const side of [-1, 1]) sock(g, look, side, 1); });
      line(g, look);
    }
    if (lampOn) { g.line([[at.lx, Math.min(y0 - 20, at.ly - 99)], [at.lx, at.ly - 98]], { stroke: look.edge, thick: 4.6 }).line([[at.lx - 0.8, Math.min(y0 - 20, at.ly - 99)], [at.lx - 0.8, at.ly - 98]], { stroke: shade(look.night, 0.35), thick: 1.4 }); lamp(g, look, { at: [at.lx, at.ly], angle: 90, r: 60, shell: mix(look.night, look.steel, 0.22), on: mix(shade(look.cream, -0.45), mix(warm, look.yellow, 0.3), lit) }); }
    // ---- the tubes. Each slat, cut down to what this kind of cone catches, drops in and lies on the others
    if (y1 > 700 && s.middle > 0) m.tubes.forEach((mid, k) => {
      const TW = m.tw, FLOOR = m.floor + 900 * (1 - phase(s.middle, 0, 0.4)), tx = mid + (k - 1) * 640 * (1 - phase(s.others, 0, 0.4)), pour = k === 1 ? clamp((s.middle - 0.14) / 0.86) : clamp((s.others - 0.3) / 0.7), late = k === 1 ? 0 : 0.1 * (k === 2);
      for (const side of [0, 1]) {
        const x = tx + (side ? m.gap : -m.gap); tube(g, look, m, x, FLOOR, true); let y = FLOOR + 7; const inside = [[x - TW / 2 + 1.5, 0], [x - TW / 2 + 1.5, FLOOR - 3], [x - TW / 2 + 9, FLOOR + 6.5], [x + TW / 2 - 9, FLOOR + 6.5], [x + TW / 2 - 1.5, FLOOR - 3], [x + TW / 2 - 1.5, 0]];
        [...IDS].reverse().forEach((i, n) => {
          const t = layer(m, side, L, i, k), u = phase(pour, 0.012 * n + late, 0.5 + 0.012 * n + late); y -= t; if (u <= 0 || t < 0.1) return;
          const [sx, sy, sw, sh] = slat(m, side, L, i), drop = u * u * (3 - 2 * u), over = smooth(u / 0.62), wd = lerp(sw * 0.88, TW - 3, smooth((u - 0.2) / 0.5)), hh = lerp(sh * (1 - 0.25 * u), t, smooth(u / 0.75));
          const put = () => bar(g, look, lerp(sx + sw * 0.06 + sw * 0.44, x, over) - wd / 2, lerp(sy + sh, y + t, drop) - hh, wd, hh, NM[i], u < 1 || t > 3 ? 1 : 0); if (u > 0.9 && y + t > FLOOR - 9) g.with({ clip: inside }, put); else put();
        });
        tube(g, look, m, x, FLOOR, false); tag(g, look, side, [x, FLOOR + 20], 0.1, home);
        if (s.level > 0) { const a = phase(s.level, 0.7, 1) * (k === 1 ? 1 : phase(s.others, 0.75, 1)); g.line([[x - TW / 2 - 9, y], [lerp(x - TW / 2 - 9, x + TW / 2 + 9, a), y]], { stroke: look.red, width: a > 0 ? 2.4 : 0 }); }
      }
      if (!env.thumb) g.label(["blue cones", "green cones", "red cones"][k], [tx, FLOOR - m.up - 11 - 9 * g.px], { size: 14, color: look.ink });
    });
  },
  notes: {
    answer: "The two dyes send back different mixtures of light. The eye has only three kinds of cone cells, and each reports a single total. In the shop's light all three totals agree, so they match. Mixtures of light that match like this are called metamers. A warm bulb feeds the dyes other light, so the totals come apart, and so do the colors.",
    meet: [
      ["Every screen", "A lemon on a screen sends you hardly any yellow light, mostly red and green. A real lemon sends back everything from green to red. Your cones give the same report."],
      ["Car repairs", "A repainted door can match in the workshop and show in the street. Paint shops check a match under more than one lamp."],
      ["Black and navy", "Dark and grayish colors are the easiest to confuse, which is why socks are the classic case. Take both to a window before you buy."],
      ["These two dyes", "They were calculated for this page to clash as much as possible. In real shops the difference is usually smaller."],
    ],
    number: ["3", "How many amounts the brain gets from any patch of color, however complicated the light is."],
    wrong: ["If two things are the same color, they send back the same light.", "They only need to give the cones the same three totals. Endless different mixtures of light can do that."],
    about: { name: "Metamerism (color)", wiki: "https://en.wikipedia.org/wiki/Metamerism_(color)" }, see: ["optics/cone-cells", "color/color-constancy", "color/additive-color", "design/cmyk"],
  },
};
