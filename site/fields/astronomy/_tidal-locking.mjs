// The two big set pieces of tidal-locking: how the spin runs down, and the view from the Moon.
import { TAU, add, clamp, hash, lerp, phase, rad, range, spread, through } from "../../engine/math.mjs";
import { mix, shade } from "./parts.mjs";

// The Moon's turn, measured from the line to Earth. Two things act on it: a steady drag from rock that bends late, and a pull that
// lines the long end up with Earth, as sin 2a. Time runs from 0 to 1. The start speed is chosen so that the pin ends up facing us.
export const START = rad(70);
const N = 2400, run = (w0) => { const a = [START], w = [w0]; for (let i = 0; i < N * 3; i++) { const h = 1 / (N * 3), v = w.at(-1) - (150 * Math.tanh(w.at(-1) / 11) + 520 * Math.sin(2 * a.at(-1))) * h; w.push(v); a.push(a.at(-1) + v * h); } return a.filter((_, i) => i % 3 === 0); };
const TURNS = 5, TABLE = run(94.25).map((a) => a - TURNS * TAU);
/** Turn of the Moon at time u, in radians. It ends at 0, with the pin toward Earth. */
export const turned = (u) => { const x = clamp(u) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(TABLE[i], TABLE[i + 1], x - i) * (1 - clamp((u - 0.86) / 0.14)); };
const CAUGHT = TABLE.findLastIndex((a) => Math.abs(a) > Math.PI / 2) / N;
/** Where the long end points at time u: a little past Earth while the Moon still spins, and fixed to the rock once it is caught. */
export const longEnd = (u) => { const k = clamp((u - CAUGHT) / 0.05); return lerp(LATE, turned(u), k * k * (3 - 2 * k)); };
export const LATE = rad(24);

// Standing on the near side. The scene is drawn 1440 wide around 0,0, or 560 on a phone.
/** Where Earth hangs in the lunar sky, and how wide it is. */
export const HANGS = (tall) => (tall ? { at: [48, -215], r: 98 } : { at: [262, -168], r: 142 });
export const HORIZON = (tall) => (tall ? 60 : 118);
/** Where the walker stands, on the very top of the Moon, and how far down its middle is. The horizon is a little rounder than the real one. */
export const STAND = (tall) => (tall ? [-92, 178] : [-150, 236]), HILL = 9000;
/** The black sky of a world without air. */
export function lunarSky(g, look, { tall }, k) {
  const W = 2200, H = HORIZON(tall); if (k <= 0) return;
  g.with({ alpha: k }, () => { g.rect(-W, -W, 2 * W, 2 * W, { fill: g.linear([0, -500], [0, H], [[0, shade(look.edge, -0.35)], [1, look.edge]]) }); for (let i = 0; i < 120; i++) { const b = hash(i, 503); g.circle([spread(i, 501) * 1000, -620 + hash(i, 502) * 700], 0.7 + 1.5 * b ** 5, { fill: look.cream, alpha: 0.2 + 0.6 * b }); } });
}
/** The ground and the walker. near: 1 when we stand on it, less while we are still high above. */
export function lunarGround(g, look, { tall }, near = 1) {
  const F = STAND(tall), H = HORIZON(tall), bend = (x) => HILL - Math.sqrt(HILL ** 2 - (x - F[0]) ** 2), high = 1 / Math.min(1, near), W = Math.min(HILL * 0.97, 2600 * high), deep = high ** 2.4, C = look.moon, dust = mix(C, look.ground, 0.3);
  {
    {
      // round old mountains, bright on the side that faces the Sun
      for (const [i, [x, h, l]] of [[-690, 74, 210], [-300, 58, 260], [610, 96, 250], [250, 44, 230], [-520, 112, 190], [430, 70, 170], [820, 66, 220], [-120, 34, 190], [-1010, 88, 240], [1080, 108, 260], [-1330, 60, 220], [1420, 72, 240], [-1680, 96, 260], [1790, 90, 250]].entries()) {
        const down = bend(x); g.with({ at: [0, down] }, () => {
        const top = range(49, (k) => { const u = k / 24 - 1; return [x + u * l, H + 6 - h * (Math.cos((u * Math.PI) / 2) ** 1.5) * (1 + 0.1 * Math.sin(k * 0.9 + i * 2)) - 3 * Math.sin(k * 1.7 + i)]; });
        g.poly([...top, [x + l, H + 20], [x - l, H + 20]], { fill: g.linear([x - l * 0.6, H - h * 0.9], [x + l * 0.62, H + h * 0.5], [[0, mix(C, look.ground, 0.22)], [0.42, mix(C, look.ground, 0.4)], [0.6, mix(look.ground, look.edge, 0.4)], [1, look.edge]]) });
        for (let j = 0; j < 9; j++) { const k = 6 + j * 2.1, a = top[Math.round(k)]; g.line([a, [a[0] - 10 - j * 3, lerp(a[1], H + 8, 0.45 + 0.3 * hash(i * 9 + j, 505))]], { stroke: shade(C, 0.1), thick: 0.9, alpha: 0.3 }); } });
      }
    }
    // the plain, with its craters getting flatter and smaller toward the horizon
    const line = range(201, (i) => { const x = lerp(-W, W, i / 200); return [x, H + bend(x) - 3 * Math.sin(x * 0.004) - 2 * Math.sin(x * 0.017)]; });
    g.poly([...line, [W, H + HILL], [-W, H + HILL]], { fill: g.linear([0, H], [0, H + (tall ? 330 : 300) * deep], [[0, mix(C, look.ground, 0.24)], [0.4, dust], [1, mix(look.ground, look.edge, 0.4)]]) });
    const pits = range(120, (i) => { const u = hash(i, 511) ** 1.25, y = H + 7 + 300 * u; const x = i < 64 ? spread(i, 512) * 820 : Math.sign(spread(i, 512)) * lerp(800, 2100, hash(i, 514)); return { y: y + bend(x), x, r: (3 + 62 * u) * (0.25 + 0.85 * hash(i, 513) ** 2.4) }; }).sort((a, b) => a.y - b.y);
    for (const { x, y, r: s } of pits) { const fade = clamp(1.25 - (y - H) / 260), q = 0.24 + 0.14 * clamp((y - H) / 260); g.ellipse([x + s * 0.14, y - s * 0.03], s * 1.2, s * 1.2 * q, { fill: shade(C, 0.12), alpha: 0.5 * fade }).ellipse([x, y], s, s * q, { fill: mix(look.edge, look.ground, 0.4), alpha: 0.86 * fade }).ellipse([x + s * 0.24, y + s * q * 0.2], s * 0.72, s * q * 0.74, { fill: mix(C, look.ground, 0.32), alpha: 0.9 * fade }); }
    for (let i = 0; i < 90; i++) { const u = hash(i, 521), y = H + 8 + 250 * u, x = spread(i, 522) * 780, s = (0.8 + 7 * u) * (0.3 + 0.7 * hash(i, 523) ** 2), fade = clamp(1.3 - (y - H) / 240); g.poly([[x, y], [x + s * 5, y + s * 0.9], [x + s * 5, y + s * 1.3], [x, y + s * 0.6]], { fill: look.edge, alpha: 0.55 * fade }).poly([[x - s, y + s * 0.5], [x - s * 0.7, y - s * 0.6], [x + s * 0.2, y - s], [x + s, y - s * 0.2], [x + s * 0.9, y + s * 0.6]], { fill: g.linear([x - s, 0], [x + s, 0], [[0, shade(C, 0.15)], [1, mix(C, look.edge, 0.7)]]), alpha: fade }); }
    const m = tall ? 1.15 : 1.5; // where the walker stands
    for (let i = 0; i < 26; i++) { const u = i / 26, p = [lerp(F[0] - 6, F[0] - (tall ? 260 : 560), u ** 0.9), lerp(F[1] + 2, F[1] - 70, u) + 5 * Math.sin(i * 0.6) + (i % 2 ? 4 : -4) * (1 - u)]; g.ellipse(p, 6 * m * (1 - 0.6 * u), 2 * m * (1 - 0.6 * u), { fill: look.edge, alpha: 0.6 }); }
    g.with({ at: F, scale: m }, () => {
      g.poly(through([[-9, 1], [10, -2], [70, 7], [150, 17], [178, 25], [160, 29], [100, 20], [40, 11]], 6, true), { fill: look.edge, alpha: 0.72 });
      const suit = g.linear([-16, 0], [16, 0], [[0, shade(look.cream, 0.1)], [0.45, shade(look.cream, -0.14)], [1, mix(look.cream, look.edge, 0.62)]]), E1 = { stroke: look.edge, thick: 1 }, limb = (pts, wd) => g.line(pts, { stroke: look.edge, thick: wd + 2 }).line(pts, { stroke: mix(look.cream, look.ground, 0.16), thick: wd }).line(pts.map((p) => add(p, [-wd * 0.22, 0])), { stroke: shade(look.cream, 0.1), thick: wd * 0.4 });
      limb(through([[5, -34], [7, -18], [6, -4]], 5), 8); limb(through([[-5, -34], [-6, -18], [-7, -4]], 5), 8.4);
      for (const x of [-9, 5]) g.poly([[x - 5, 0], [x - 4, -5], [x + 5, -5], [x + 8, 0]], { fill: shade(look.moon, -0.35), ...E1 });
      g.poly(through([[-13, -66], [-15, -48], [-11, -42], [3, -42], [3, -68], [-9, -70]], 5, true), { fill: shade(look.moon, -0.16), ...E1 }); // the pack on their back
      g.poly(through([[-8, -34], [-9, -52], [-7, -64], [2, -67], [9, -63], [10, -50], [9, -34], [0, -31]], 6, true), { fill: suit, ...E1 }).line([[-8.6, -44], [9.6, -44]], { stroke: look.edge, thick: 1, alpha: 0.7 });
      limb(through([[6, -60], [14, -52], [17, -42]], 5), 6.4);
      const h = [1.5, -76]; g.circle(h, 10.4, { fill: g.radial(h, 12, [[0, shade(look.cream, 0.15)], [1, shade(look.cream, -0.3)]], add(h, [-4, -5])), ...E1 }); g.poly(range(25, (i) => { const f = (i / 24) * TAU; return add(add(h, [3.6, -1.6]), [6.4 * Math.cos(f), 6.6 * Math.sin(f)]); }), { fill: g.linear(add(h, [-2, -8]), add(h, [9, 5]), [[0, look.light], [0.4, look.sun], [1, shade(look.brass, -0.5)]]), ...E1 });
    });
  }
}
