import { add, clamp, cubic, hash, lerp, phase, polar, rad, range, TAU, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bubbles, coil, cut, rivet, round, roundStops } from "./parts.mjs";

// A disposable lighter from the side, 12 units to the millimeter. The wheel's axle is at [0, 0]. The thumb pulls the top of the wheel to the left,
// so its bottom edge moves right, over the flint and toward the jet, and that is where the sparks go.
const R = 52.5, TEETH = 44, PIVOT = [24, 70], LEAN = 9, JET = 88, BASE = 880, LEVEL = 400;
const wheelShape = range(TEETH, (i) => { const p = TAU / TEETH, a = i * p; return [polar(46.5, a), polar(R, a + p * 0.1), polar(49.5, a + p * 0.62)]; }).flat();
const lever = through([[-152, 14], [-140, 3], [-104, 6], [-70, 17], [-58, 42], [-34, 59], [30, 60], [112, 58], [113, 71], [60, 78], [-40, 82], [-86, 62], [-146, 42]], 5, true);
const thumb = through([[80, -58], [68, -98], [22, -138], [-60, -164], [-160, -180], [-262, -204], [-385, -190], [-500, -105], [-580, 70], [-622, 320], [-640, 760], [-640, 1700], [-40, 1700], [-70, 900], [-150, 560], [-205, 380], [-236, 240], [-268, 120], [-286, 34], [-236, -12], [-150, -14], [-72, 1], [0, 2], [54, -20]], 6, true);
const tilted = (press) => (p) => turn(p, -rad(LEAN * press), PIVOT);
/** One speck of flint: carried along by a tooth, then thrown off. u: 0 to 1 through its life. */
const speck = (i, u) => {
  const off = lerp(1.18, 0.78, hash(i, 3)), a0 = Math.PI / 2 + 0.16 - 0.3 * hash(i, 4), ride = 0.16;
  if (u < ride) return polar(R - 1, lerp(a0, off, u / ride));
  const k = (u - ride) / (1 - ride), d = off + (hash(i, 5) - 0.5) * 0.5, far = (150 + 170 * hash(i, 6)) * (1 - (1 - k) ** 1.7), p = polar(R - 1, off);
  return [p[0] + Math.sin(d) * far, p[1] - Math.cos(d) * far + 46 * k * k];
};
function sparks(g, look, life, amount, n) {
  if (amount <= 0.01) return;
  for (let i = 0; i < n; i++) {
    const u = life(i); if (u <= 0 || u >= 1) continue;
    const p = speck(i, u), q = speck(i, Math.max(0, u - 0.035 - 0.03 * u)), hot = phase(u, 0.12, 0.26), end = 1 - phase(u, 0.72, 1), a = amount * end, c = mix(mix(look.blue, look.hot, hot), look.glow, phase(u, 0.2, 0.42));
    if (hot > 0) g.circle(p, 15 * hot, { fill: g.radial(p, 15 * hot, [[0, alpha(look.hot, 0.55)], [1, alpha(look.hot, 0)]]), alpha: a });
    const r = lerp(1.9, 1.3, u) * (0.7 + 0.6 * hash(i, 9)) * Math.min(1, u * 14), d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, m = [(-(p[1] - q[1]) / d) * r * 0.85, ((p[0] - q[0]) / d) * r * 0.85];
    if (hot > 0) g.poly([q, add(p, m), add(p, m, -1)], { fill: c, alpha: a * hot });
    g.poly(range(5, (k) => polar(r * (0.75 + 0.5 * hash(i * 5 + k, 10)), k * 1.257 + u * 9 + i, p)), { fill: mix(c, look.cream, 0.55 * hot), alpha: a });
    // a hot speck bursts at the end, as cerium does
    if (i % 3 === 0 && u > 0.6) { const b = phase(u, 0.6, 0.85) * 13; g.line(range(5, (k) => [polar(b * 0.4, k * 1.26 + i, p), polar(b, k * 1.26 + i, p)]), { stroke: look.glow, thick: 1.1, cap: "round", alpha: a * 0.9 }); }
  }
}

/** A butane flame: it stands on the jet with a narrow blue foot, is almost clear just above that, and only then turns yellow. It fits inside the steel hood. */
function fireOn(g, look, { at, h, t, on }) {
  if (on <= 0.01) return;
  const H = h * on * (1 + 0.035 * Math.sin(t * 11) + 0.02 * Math.sin(t * 23 + 1)), W = 44 * (0.55 + 0.45 * on), sway = (u) => H * 0.05 * u * u * Math.sin(t * 6 - u * 2.4), blue = mix(look.blue, look.water, 0.5), c = add(at, [0, -h * 0.4]);
  const wide = (u, foot) => (u < 0.36 ? foot + (1 - foot) * (phase(u, 0, 0.36) + 1 - (1 - u / 0.36) ** 2) * 0.5 : (1 - ((u - 0.36) / 0.64) ** 1.9) * (1 - 0.18 * phase(u, 0.55, 1)));
  const tongue = (u0, u1, w, foot) => { const side = (k) => range(31, (i) => { const v = i / 30, u = lerp(u0, u1, v); return add(at, [k * W * w * wide(v, foot) + sway(u), -H * u]); }); return [...side(1), ...side(-1).reverse()]; };
  g.circle(c, h * 1.3, { fill: g.radial(c, h * 1.3, [[0, alpha(look.glow, 0.4 * on)], [0.5, alpha(look.hot, 0.1 * on)], [1, alpha(look.hot, 0)]]) });
  g.poly(tongue(0, 1, 1, 0.13), { fill: g.linear(at, add(at, [0, -H]), [[0, alpha(blue, 0.95)], [0.09, alpha(blue, 0.6)], [0.15, alpha(blue, 0.14)], [0.155, alpha(look.hot, 0.2)], [0.29, look.hot], [1, look.hot]]) });
  g.poly(tongue(0.17, 0.85, 0.77, 0.02), { fill: g.linear(add(at, [0, -H * 0.17]), add(at, [0, -H * 0.42]), [[0, alpha(mix(look.hot, look.glow, 0.6), 0.2)], [1, mix(look.hot, look.glow, 0.6)]]) });
  g.poly(tongue(0.24, 0.64, 0.5, 0.02), { fill: g.linear(add(at, [0, -H * 0.24]), add(at, [0, -H * 0.42]), [[0, alpha(look.glow, 0.45)], [1, look.glow]]) });
}

export default {
  ask: "Where does the fire in a lighter come from?",
  live: true, still: 1.75,
  opening: { roll: 1, demo: 0, hand: 0, open: 1, press: 0, spark: 0, lit: 0 },
  frame: [-520, -390, 720, 760], tall: [-330, -400, 560, 800],
  title: { set: { hand: 1, open: 0, lit: 1, press: 1 }, frame: [-590, -395, 830, 800], tall: [-330, -400, 560, 760], at: "r", room: [0, 0, 0.64, 1], flood: "dusk" },
  beats: [
    { say: "One roll of the thumb does two jobs. It turns a small steel wheel, and then it lands on a lever.", set: { hand: 1, open: 0, demo: 1 }, frame: [-400, -290, 620, 480], tall: [-270, -340, 460, 560], at: "r", flood: "dusk" },
    { say: "Under the wheel stands a short stick of metal called a flint. It is blue here. A spring keeps pushing it up against the teeth.", set: { open: 0.62 }, frame: [-170, -85, 340, 560], tall: [-165, -110, 330, 600], at: "l", flood: "dusk" },
    { say: "Turn the wheel, and its teeth scrape tiny specks of metal off the flint.", set: { spark: 1 }, frame: [-46, 14, 116, 74], tall: [-46, -30, 104, 150], at: "bl", flood: "dusk" },
    { say: "Scraping makes each speck hot. This metal catches fire in air at about 170 °C, so the specks burn as they fly. Those are the sparks.", set: { spark: 1 }, frame: [-90, -120, 320, 210], tall: [-70, -130, 240, 290], at: "tl", flood: "dusk" },
    { say: "The tank holds butane, squeezed so hard that it has turned liquid. At the top some of it is still gas, and it pushes to get out.", set: {}, frame: [-190, 78, 380, 420], tall: [-160, 70, 320, 540], at: "r", flood: "dusk" },
    { say: "The lever tips like a seesaw. One end goes down, the other end lifts the jet off its seat, and gas rushes up through the middle.", set: { press: 1 }, frame: [-172, -60, 340, 262], tall: [-20, -60, 190, 280], at: "l", flood: "dusk" },
    { say: "The sparks fly right through the gas, and it catches fire.", size: "l", set: { press: 1, spark: 1, lit: 1 }, frame: [-165, -330, 420, 420], tall: [-160, -350, 330, 470], at: "l", flood: "dusk" },
    { say: "The wheel brings the heat and the lever brings the gas. One spark is enough, because the flame then lights all the gas that follows.", set: { hand: 1, press: 1, lit: 1 }, frame: [-640, -380, 900, 1080], tall: [-470, -390, 720, 1090], at: "r", flood: "dusk" },
  ],
  play: { say: "Hold the lever down and spin the wheel. Then try one without the other.", set: { hand: 0, press: 1, lit: 0, spark: 0 }, frame: [-172, -330, 345, 470], tall: [-165, -350, 330, 500], at: "l", flood: "dusk" },
  handles: [{ key: "press", min: 0, max: 1, label: "How far the lever is pressed down", from: 9, value: (s) => (s.press < 0.05 ? "The lever is up and the jet sits shut" : `The lever is ${Math.round(s.press * 100)} percent down, and gas streams from the jet`), at: (s) => tilted(s.press)([-112, 18]) }],
  buttons: [{ name: "spin", label: "Spin the wheel", from: 9, lasts: 3, says: (s) => (s.press > 0.16 ? "Sparks fly through the gas and a flame stands on the jet" : s.press > 0.05 ? "Sparks fly, but there is too little gas to light" : "Sparks fly and die. There is no gas for them to light") }],
  draw(g, s, { look, t, since, hands, px }) {
    const q = t % 3.4, spun = hands ? since.spin ?? Infinity : Infinity;
    const roll = lerp(s.roll, phase(q, 0.5, 1) * (1 - phase(q, 2.7, 3.3)), s.demo), thumbPress = phase(roll, 0.72, 1), press = Math.max(s.press, thumbPress * s.demo), lit = Math.max(s.lit, s.demo * phase(q, 0.95, 1.15) * (1 - phase(q, 2.66, 2.8)), hands && spun < Infinity ? phase(spun, 0.3, 0.55) * phase(s.press, 0.12, 0.4) : 0);
    const angle = -s.spark * ((t * 1.7) % TAU) - (1 - roll) * -1.6 - (spun < Infinity ? (TAU / 3) * phase(spun, 0, 0.45) : 0), tip = tilted(press), lift = 64 * Math.sin(rad(LEAN * press)), mouth = [JET, -4 - lift];
    const fire = [JET, -150], lamp = (r, k) => g.radial(fire, r, [[0, alpha(look.glow, k * lit)], [0.5, alpha(look.hot, k * 0.3 * lit)], [1, alpha(look.hot, 0)]]);
    g.flood(look.dusk);
    g.circle(fire, 900, { fill: lamp(900, 0.34) });
    // the hand: the thumb goes over the top, the fingers wrap behind
    const c0 = [-8, -R], c1 = [-62, -62], c2 = [-110, 9 + 20 * press], k = roll, at = add([(1 - k) ** 2 * c0[0] + 2 * k * (1 - k) * c1[0] + k * k * c2[0], (1 - k) ** 2 * c0[1] + 2 * k * (1 - k) * c1[1] + k * k * c2[1]], [-1500, 260], (1 - s.hand) ** 1.4), rot = rad(lerp(9, -3, roll)), away = -1500 * (1 - s.hand) ** 1.4;
    const thumbs = (front) => s.hand > 0.002 && g.with({ at, rot, clip: undefined }, () => g.with(front ? { clip: [[-900, -400], [200, -400], [200, 30], [-900, 30]] } : {}, () => {
      g.poly(thumb, { fill: g.linear([-420, -260], [-120, 420], [[0, shade(look.hand, 0.2)], [0.4, look.hand], [1, shade(look.hand, -0.42)]]), stroke: look.edge, width: 1.5 });
      const f = turn([fire[0] - at[0], fire[1] - at[1]], -rot); g.poly(thumb, { fill: g.radial(f, 560, [[0, alpha(look.glow, 0.62 * lit)], [0.5, alpha(look.hot, 0.2 * lit)], [1, alpha(look.hot, 0)]]) });
      g.poly(through([[73, -86], [42, -125], [-18, -150], [-74, -164], [-66, -147], [-14, -130], [36, -106]], 5, true), { fill: mix(shade(look.hand, 0.55), look.glow, 0.3 * lit), stroke: shade(look.hand, -0.5), width: 1 });
      g.line([cubic([-236, -200], [-226, -180], [-224, -160], [-232, -140], 10), cubic([-262, -202], [-250, -178], [-248, -152], [-258, -126], 10), cubic([-288, -200], [-278, -182], [-276, -162], [-284, -142], 10), cubic([-216, -18], [-206, -30], [-204, -44], [-210, -58], 8)], { stroke: shade(look.hand, -0.5), width: 1.2 });
    }));
    if (s.hand > 0.002) for (let i = 3; i >= 0; i--) { const y = 236 + i * 158, x = [214, 232, 222, 192][i] + away; g.rect(x - 660, y, 660, 170, { r: 82, fill: g.linear([0, y], [0, y + 170], [[0, shade(look.hand, 0.16)], [0.45, look.hand], [1, shade(look.hand, -0.45)]]), stroke: look.edge, width: 1.4 }); g.rect(x - 660, y, 660, 170, { r: 82, fill: lamp(760, 0.4) }); }
    thumbs(false);

    // the bracket that carries the axle, behind the flint
    g.poly([[-34, 90], [-16, -8], [0, -20], [16, -8], [34, 90]], { fill: g.linear([-34, 0], [34, 0], roundStops(shade(look.steel, -0.42))), stroke: look.edge, width: 1.2 });

    if (s.open > 0) {
      // the tank: back wall, gas at the top, liquid below
      const inside = [[-137, 102], [137, 102], [137, BASE - 18], [-137, BASE - 18]], liquid = mix(look.water, look.mint, 0.45);
      g.poly(inside, { fill: g.linear([-137, 0], [137, 0], [[0, shade(look.mint, -0.5)], [0.3, shade(look.mint, -0.38)], [1, shade(look.mint, -0.62)]]) });
      g.poly([[-137, LEVEL], [137, LEVEL], [137, BASE - 18], [-137, BASE - 18]], { fill: g.linear([-137, LEVEL], [137, BASE], [[0, alpha(liquid, 0.86)], [0.5, alpha(shade(liquid, -0.14), 0.86)], [1, alpha(shade(liquid, -0.36), 0.9)]]) });
      g.with({ clip: inside }, () => bubbles(g, look, { from: range(9, (i) => [-115 + i * 29, 800 - 220 * hash(i, 44)]), level: LEVEL, t, amount: press, n: 34, size: 6, speed: 0.7 }));
      g.poly([[-137, LEVEL - 5], [-120, LEVEL], [120, LEVEL], [137, LEVEL - 5], [137, LEVEL + 7], [-137, LEVEL + 7]], { fill: shade(liquid, 0.45), stroke: shade(liquid, -0.4), width: 0.9 });
      // the same specks, packed close in the liquid and far apart in the gas
      for (let i = 0; i < 20 * 33; i++) { const row = Math.floor(i / 20), x = -129 + (i % 20) * 13.6 + (row % 2 ? 5 : 0) + 3 * Math.sin(t * 0.8 + i * 1.7), y = LEVEL + 14 + row * 13.6 + 3 * Math.cos(t * 0.7 + i * 2.3); g.circle([x, y], 2.5, { fill: look.cream, alpha: 0.5 }); }
      for (let i = 0; i < 74; i++) { const x = -126 + 252 * hash(i, 11), y = 114 + 272 * hash(i, 12); g.circle([x + 9 * Math.sin(t * (1.3 + hash(i, 13)) + i), y + 9 * Math.cos(t * (1.1 + hash(i, 14)) + i * 2)], 2.5, { fill: look.cream, alpha: 0.8 }); }
      // the lever, passing behind the flint's tube
      const L = lever.map(tip); g.poly(L, { fill: g.linear([0, 0], [0, 84], [[0, shade(look.plum, 0.34)], [0.4, look.plum], [1, shade(look.plum, -0.3)]]), stroke: look.edge, width: 1.4 }).line(range(5, (i) => [tip([-140 + i * 14, 8 + i * 1.8]), tip([-138 + i * 14, 17 + i * 1.8])]), { stroke: shade(look.plum, 0.6), width: 1.2 });
      rivet(g, look, PIVOT, 7);
      // the shell, cut through
      const wall = [[[-150, 50], [-137, 50], [-137, 86], [-27, 86], [-27, 102], [-137, 102], [-137, BASE - 18], [137, BASE - 18], [137, 102], [120, 102], [120, 86], [150, 86], [150, BASE - 14], [136, BASE], [-136, BASE], [-150, BASE - 14]], [[27, 86], [56, 86], [56, 102], [27, 102]]];
      for (const p of wall) cut(g, look, p, look.mint, { gap: 7 });
      // flint, spring and tube
      g.rect(-18, 64, 36, 378, { fill: g.linear([-18, 0], [18, 0], [[0, shade(look.steel, -0.62)], [0.5, shade(look.steel, -0.45)], [1, shade(look.steel, -0.66)]]) });
      coil(g, look, { a: [0, 134], b: [0, 436], r: 12.5, turns: 21, thick: 3.6, color: look.steel, tilt: 0.3 });
      round(g, look, { x: -14, y: 121, w: 28, h: 10, color: look.brass, r: 2 });
      const flint = [...range(13, (i) => { const x = -14.5 + (29 * i) / 12; return [x, Math.sqrt((R + 0.3) ** 2 - x * x)]; }), [14.5, 121], [-14.5, 121]];
      g.poly(flint, { fill: g.linear([-14.5, 0], [14.5, 0], roundStops(look.blue)), stroke: look.edge, width: 1.3 });
      for (let i = 0; i < 80; i++) g.poly(range(4, (k) => polar((0.2 + 0.36 * hash(i, 63)) * (0.6 + 0.8 * hash(i * 4 + k, 65)), k * 1.57 + i, [-13 + 26 * hash(i, 61), 57 + 61 * hash(i, 62)])), { fill: shade(look.blue, hash(i, 64) > 0.5 ? 0.45 : -0.45), alpha: 0.6 });
      g.line([range(9, (i) => { const x = -12 + 3 * i; return [x, Math.sqrt((R + 2.4) ** 2 - x * x)]; })], { stroke: shade(look.blue, 0.6), width: 1.2 });
      for (const x of [-26, 17]) cut(g, look, [[x, 64], [x + 9, 64], [x + 9, 442], [x, 442]], look.steel, { gap: 6 });
      cut(g, look, [[-26, 438], [26, 438], [26, 452], [-26, 452]], look.steel, { gap: 6 });
      // the valve: a jet held down on its seat by a spring
      g.rect(64, 98, 48, 66, { fill: shade(look.brass, -0.62) });
      coil(g, look, { a: [JET, 108 - lift * 0.1], b: [JET, 146 - lift], r: 16, turns: 4, thick: 2.8, color: look.steel, part: "back" });
      const J = (y) => y - lift;
      for (const x of [81, 91]) g.rect(x, J(-4), 4.4, 150, { fill: g.linear([x, 0], [x + 4.4, 0], [[0, shade(look.cream, -0.05)], [1, shade(look.cream, -0.35)]]), stroke: look.edge, width: 1 });
      g.rect(85.4, J(-4), 5.6, 142, { fill: shade(look.night, 0.1) }); g.rect(80, J(130), 16, 5, { fill: shade(look.night, 0.1) });
      for (const x of [70, 95.4]) g.rect(x, J(47), 11, 10, { r: 1.5, fill: g.linear([0, J(47)], [0, J(57)], [[0, shade(look.cream, 0.2)], [1, shade(look.cream, -0.3)]]), stroke: look.edge, width: 1 });
      g.rect(75, J(146), 26.4, 11, { r: 2, fill: look.plum, stroke: look.edge, width: 1.1 });
      coil(g, look, { a: [JET, 108 - lift * 0.1], b: [JET, 146 - lift], r: 16, turns: 4, thick: 2.8, color: look.steel, part: "front" });
      for (const p of [[[56, 84], [80, 84], [80, 98], [64, 98], [64, 157], [82, 157], [82, 186], [74, 186], [74, 167], [56, 167]], [[120, 84], [96, 84], [96, 98], [112, 98], [112, 157], [94, 157], [94, 186], [102, 186], [102, 167], [120, 167]]]) cut(g, look, p, look.brass, { gap: 5 });
      for (const x of [76, 95.4]) g.rect(x, 86, 5, 10, { r: 2, fill: look.plum, stroke: look.edge, width: 0.8 });
      // gas on its way up through the valve
      if (press > 0.02) for (let i = 0; i < 40; i++) {
        const u = (t * 0.9 + i / 40) % 1, side = i % 2 ? 1 : -1, w = hash(i, 15) - 0.5, y = lerp(215, -4, u);
        const x = y > 158 ? JET + w * 9 : y > 134 ? JET + side * lerp(17, 10, phase(y, 158, 134)) : JET + w * 3.4;
        g.circle([x, y > 134 && y <= 158 ? y - lift * 0.5 : y], 1.7, { fill: look.cream, alpha: press * Math.min(1, u * 8) });
      }
      cut(g, look, [[142, 86], [142, -50], [120, -54], [120, -62], [150, -62], [150, 86]], look.steel, { gap: 6 });
    }
    // gas in the open air, before and under the flame
    if (press > 0.02) for (let i = 0; i < 46; i++) { const u = (t * 0.75 + i / 46) % 1, w = (hash(i, 16) - 0.5) * 2, h = lerp(270, 30, lit); g.circle([JET + w * (3 + lerp(34, 6, lit) * u ** 1.2) + 5 * u * Math.sin(t * 3 + i), mouth[1] - h * u ** 0.85], 1.9 + u * 1.6, { fill: look.cream, alpha: press * (0.85 - 0.45 * lit) * Math.min(1, u * 9) * (1 - u) ** 0.8 }); }
    fireOn(g, look, { at: mouth, h: 292, t, on: lit });
    // the wheel
    g.with({ rot: angle }, () => {
      g.poly(wheelShape, { fill: shade(look.steel, -0.12), stroke: look.edge, width: 1.5 });
      g.line(range(TEETH, (i) => [polar(40, (i * TAU) / TEETH), polar(46.5, (i * TAU) / TEETH)]), { stroke: shade(look.steel, -0.6), width: 1 });
    });
    const lit0 = (r, a, b) => g.linear([-r * 0.6, -r], [r * 0.6, r], [[0, shade(look.steel, a)], [0.45, look.steel], [1, shade(look.steel, b)]]);
    g.circle([0, 0], 40, { fill: lit0(40, 0.6, -0.45), stroke: look.edge, width: 1.1 }).circle([0, 0], 31, { fill: lit0(31, -0.3, 0.25), stroke: shade(look.steel, -0.5), width: 0.9 });
    g.with({ rot: angle }, () => { for (let i = 0; i < 3; i++) g.circle(polar(21, (i * TAU) / 3 - 0.5), 5.4, { fill: shade(look.steel, -0.68), stroke: look.edge, width: 0.9 }); });
    g.circle([0, 0], R, { fill: g.radial([90, -90], 130, [[0, alpha(look.glow, 0.5 * lit)], [1, alpha(look.hot, 0)]]) });
    rivet(g, look, [0, 0], 10, look.brass);
    sparks(g, look, (i) => (t * (0.75 + 0.35 * hash(i, 1)) + hash(i, 2)) % 1, s.spark, 64);
    if (s.demo > 0) sparks(g, look, (i) => (q - 0.62 - 0.34 * hash(i, 2)) / 0.5, s.demo, 40);
    if (spun < 1.2) sparks(g, look, (i) => (spun - 0.05 - 0.38 * hash(i, 2)) / 0.5, 1, 46);

    // the outside, drawn down from the top as the lighter is cut open
    const y0 = lerp(-90, BASE + 30, s.open);
    if (s.open < 1) g.with({ clip: [[-400, y0], [400, y0], [400, 1200], [-400, 1200]] }, () => {
      const L = lever.map(tip); g.with({ clip: [[-160, -40], [-40, -40], [-40, 47], [-160, 47]] }, () => g.poly(L, { fill: g.linear([0, 0], [0, 60], [[0, shade(look.plum, 0.4)], [0.5, look.plum], [1, shade(look.plum, -0.3)]]), stroke: look.edge, width: 1.4 }).line(range(5, (i) => [tip([-140 + i * 14, 8 + i * 1.8]), tip([-138 + i * 14, 17 + i * 1.8])]), { stroke: shade(look.plum, 0.6), width: 1.2 }));
      const body = [[-150, 60], [150, 60], [150, BASE - 14], [136, BASE], [-136, BASE], [-150, BASE - 14]];
      g.poly(body, { fill: g.linear([-150, 0], [150, 0], roundStops(look.mint)), stroke: look.edge, width: 1.5 });
      g.rect(-150, 560, 300, 190, { fill: g.linear([-150, 0], [150, 0], roundStops(look.cream)) }); g.with({ clip: [[-150, 560], [150, 560], [150, 750], [-150, 750]] }, () => { g.circle([0, 750], 74, { fill: look.hot, stroke: look.edge, width: 1 }); g.line(range(13, (i) => [polar(88, Math.PI + (i * Math.PI) / 12, [0, 750]), polar(i % 2 ? 128 : 160, Math.PI + (i * Math.PI) / 12, [0, 750])]), { stroke: look.plum, thick: 7, cap: "butt" }); }); g.line([[[-150, 560], [150, 560]], [[-150, 750], [150, 750]]], { stroke: look.edge, width: 1.1 });
      g.poly(body, { fill: g.radial(fire, 620, [[0, alpha(look.glow, 0.55 * lit)], [0.5, alpha(look.hot, 0.14 * lit)], [1, alpha(look.hot, 0)]]) });
      round(g, look, { x: -152, y: 44, w: 304, h: 30, color: look.steel, r: 3, width: 1.4 });
      const hood = [[42, 46], [42, 6], [58, -30], [58, -62], [150, -62], [150, 46]];
      g.poly(hood, { fill: g.linear([42, 0], [150, 0], roundStops(look.steel)), stroke: look.edge, width: 1.5 }).line([[60, -58], [148, -58]], { stroke: shade(look.steel, 0.75), width: 1.6 });
      for (const [x, y] of [[84, -30], [118, -30], [84, 8], [118, 8]]) g.circle([x, y], 9, { fill: mix(shade(look.steel, -0.7), look.glow, 0.85 * lit), stroke: look.edge, width: 1.1 });
    });
    thumbs(true);
  },
  notes: {
    answer: "In a gas lighter with a wheel, the fire starts with burning specks of metal. (The kind that clicks makes an electric spark.) A steel wheel scrapes them off a flint, and scraping makes them hot enough to catch fire in air. A lever lifts the jet, and butane gas streams out of the tank. The sparks light the gas, and the flame keeps lighting the gas that follows.",
    meet: [["A dying flame", "When the tank is empty the wheel still sparks. When the flint is used up you can still hear the gas hiss. A lighter can run out in two ways."], ["A cold day", "Near freezing, plain butane hardly turns into gas at all. That is why a cold lighter works better after a minute in a warm pocket."], ["Campfires", "The fire steel that hikers carry is a big stick of the same metal, scraped with a knife."], ["Clear plastic lighters", "You can watch the liquid slosh. When gas is let out, the liquid boils and bubbles rise in it."]],
    number: ["−0.5 °C", "The temperature at which plain butane boils in the open. In any warmer place, only the closed tank keeps it liquid."],
    wrong: ["The flint is a stone.", "It is a metal made to spark, a mix of cerium, iron and other metals. Carl Auer von Welsbach invented it in 1903."],
    about: { name: "Lighter", wiki: "https://en.wikipedia.org/wiki/Lighter" }, see: ["chemistry/combustion", "chemistry/pressure-and-boiling", "objects/spray-can"],
  },
};
