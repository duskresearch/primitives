// The share card of About: how the drawings come about. A pair of compasses draws an egg out of four arcs, a construction as old as Euclid's tools, and the line becomes a thing.
import { clamp, lerp, part, smooth, smoother, TAU } from "../engine/math.mjs"; import { alpha, mix, shade } from "../engine/color.mjs"; import { space } from "../engine/solid.mjs"; import { hash } from "../engine/math.mjs";
export const look = { dark: true, ground: "#23407c", ink: "#f4ecd8", soft: "#b9c6e2", rule: "#36559a", edge: "#0c1735", shadow: "#0d1a3d", brass: "#dda94b", steel: "#ccd0d2", wood: "#e0572f", chalk: "#eef0ea", shell: "#f3e3c3", freckle: "#9a6340", cream: "#f4ecd8" };
const LEG = 262, R = 100, Q = R * Math.SQRT1_2, TOP = R * (2 - Math.SQRT2), DEG = Math.PI / 180;
/** The four arcs: center, radius, from and to (0 is to the right, 90 away from us). Together they are Moss's egg. The compasses draw them in this order. */
const ARCS = [{ c: [0, 0], r: R, a: 180, b: 360 }, { c: [R, 0], r: 2 * R, a: 180, b: 135 }, { c: [0, R], r: TOP, a: 135, b: 45 }, { c: [-R, 0], r: 2 * R, a: 45, b: 0 }];
const on = (c, r, a) => [c[0] + r * Math.cos(a * DEG), c[1] + r * Math.sin(a * DEG)], EGG = [[0, 180, 360], [3, 0, 45], [2, 45, 135], [1, 135, 180]].flatMap(([j, a, b]) => Array.from({ length: 30 }, (_, i) => on(ARCS[j].c, ARCS[j].r, lerp(a, b, i / 30))));
export const LONG = 8.4; const START = 1.5, EACH = 0.95, HOP = 0.36, WAY = EACH + HOP;
export const study = {
  ask: "", live: true, still: 0, opening: { a: 0 }, frame: [-150, -238, 300, 336], title: { room: [0.4, 0.025, 1, 0.975] }, beats: [],
  draw(g, s, env) {
    const L = env.look, t = ((env.t % LONG) + LONG) % LONG, w = space(g, { yaw: 0, pitch: 61 });
    // where the work stands: the shell fades, the compasses go to the first center, and four arcs follow
    const gone = smooth(part(t, 0.7, 1.35)), k = clamp((t - START) / WAY, 0, 4), i = Math.min(3, Math.floor(k)), u = k >= 4 ? 1 : clamp(((t - START) % WAY) / EACH), hop = k >= 4 || t < START ? 0 : clamp((((t - START) % WAY) - EACH) / HOP), back = smooth(part(t, START + 4 * WAY - HOP + 0.15, START + 4 * WAY + 0.75)), shell = Math.max(1 - gone, t > START ? back : 0);
    const drawn = (j) => (t < START ? 1 - gone : j < i ? 1 : j === i ? (hop > 0 || k >= 4 ? 1 : smoother(u)) : 0);
    const spot = (j, v) => { const A = ARCS[j]; return { c: A.c, r: A.r, a: lerp(A.a, A.b, v) }; }, fly = (A, B, v) => { const e = smoother(v); return { c: [lerp(A.c[0], B.c[0], e), lerp(A.c[1], B.c[1], e)], r: lerp(A.r, B.r, e), a: lerp(A.a, B.a, e), up: 46 * Math.sin(Math.PI * v) }; };
    const wrap = { ...spot(0, 0), a: 180 }, now = t < START ? fly(spot(3, 1), { ...wrap, a: 180 }, clamp((t - 0.85) / (START - 0.85))) : hop > 0 && i < 3 ? fly(spot(i, 1), { ...spot(i + 1, 0), a: i === 0 ? 180 + 360 : ARCS[i + 1].a }, hop) : { ...spot(i, smoother(u)), up: 0 };
    w.decal([0, 0, 0], [1, 0, 0], [0, 1, 0], (g) => {
      const pen = { stroke: L.chalk, thick: 1.1, alpha: 0.5 };
      // the construction stays: a circle, its middle line, and two lines through the top of the circle
      g.circle([0, 0], R, { ...pen, alpha: 0.42 }); g.line([[-R * 1.32, 0], [R * 1.32, 0]], pen); g.line([[0, -R * 1.25], [0, R * 1.95]], { ...pen, dash: [7, 5] }); for (const m of [-1, 1]) g.line([[-R * m, 0], [on([-R * m, 0], 2 * R, m > 0 ? 45 : 135)[0] * 1.13, on([-R * m, 0], 2 * R, 45)[1] * 1.13]], pen);
      if (shell > 0.004) { g.poly(EGG, { fill: L.shell, alpha: shell }); g.with({ clip: EGG, alpha: shell }, () => { g.poly(EGG, { fill: g.radial([-28, 62], 190, [[0, alpha("#fffaf0", 0.75)], [0.35, alpha("#fffaf0", 0)], [0.62, alpha(L.freckle, 0)], [1, alpha(L.freckle, 0.62)]]) }); for (let n = 0; n < 90; n++) { const x = (hash(n, 3) * 2 - 1) * R, y = lerp(-R, R + TOP, hash(n, 5)); const d = 1.1 + 4.2 * hash(n, 7) ** 3; g.ellipse([x, y], d, d * lerp(0.7, 1, hash(n, 9)), { fill: L.freckle, alpha: 0.3 + 0.4 * hash(n, 11) }, hash(n, 13) * 3); } }); }
      if (shell > 0.004) g.with({ clip: EGG, alpha: shell * 0.5 }, () => { const o = { stroke: L.freckle, thick: 1 }; g.circle([0, 0], R, o); g.line([[-R, 0], [R, 0]], o); g.line([[0, -R], [0, R * 1.6]], { ...o, dash: [7, 5] }); for (const m of [-1, 1]) g.line([[-R * m, 0], [R * m * 0.6, R * 1.6]], o); });
      ARCS.forEach(({ c, r, a, b }, j) => { const v = drawn(j); if (v > 0.002) g.line(Array.from({ length: 41 }, (_, n) => on(c, r, lerp(a, b, (n / 40) * (t < START ? 1 : v)))), { stroke: mix(L.chalk, L.edge, shell * 0.55), thick: 3.2, cap: "round", alpha: t < START ? v : 1 }); });
      for (const p of [[0, 0], [-R, 0], [R, 0], [0, R]]) g.circle(p, 2.7, { fill: mix(L.chalk, L.freckle, shell) });
      // what the compasses keep from the lamp
      const e = on(now.c, now.r, now.a), H = Math.sqrt(LEG ** 2 - (now.r / 2) ** 2) + (now.up ?? 0), m = [(now.c[0] + e[0]) / 2 + H * 0.42, (now.c[1] + e[1]) / 2 - H * 0.2], far = (now.up ?? 0) * 0.5; g.with({ alpha: 0.17 }, () => { for (const p of [now.c, e]) g.line([[p[0] + far, p[1] - far * 0.4], m], { stroke: L.shadow, thick: 6, cap: "round" }); g.line([m, [m[0] + 20, m[1] - 9]], { stroke: L.shadow, thick: 13, cap: "round" }); });
    });
    // ---- the compasses: two legs of the same length, a hinge between them, a needle and a red pencil
    const up = now.up ?? 0, a = [...now.c, up], b = [...on(now.c, now.r, now.a), up], h = Math.sqrt(LEG ** 2 - (now.r / 2) ** 2), top = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, up + h];
    const along = (p, v) => p.map((q, n) => lerp(q, top[n], v)), rod = (p, v0, v1, o, make) => { const d = top.map((q, n) => q - p[n]), l = Math.hypot(...d), tilt = Math.acos(d[2] / l) / DEG, yaw = Math.atan2(d[1], d[0]) / DEG; make({ at: along(p, v0), turn: [["y", tilt], ["z", yaw]], h: (v1 - v0) * l, l, ...o }); };
    const F = 10, front = b[1] < a[1] ? [F, F + 20] : [F + 20, F];
    rod(a, 0, 0.13, { color: L.steel, gloss: 0.7, layer: front[1] }, (o) => w.cone({ ...o, r: 0.2, top: 2.6, n: 20 })); rod(a, 0.13, 0.2, { color: L.steel, gloss: 0.7, layer: front[1] + 1 }, (o) => w.cylinder({ ...o, r: 6.4, lines: 2 })); rod(a, 0.2, 0.95, { color: L.brass, gloss: 0.8, layer: front[1] + 2 }, (o) => w.lathe({ ...o, profile: [[5.2, 0], [5.6, 4], [8.6, o.h * 0.86], [9, o.h]], n: 28 }));
    rod(b, 0, 0.045, { color: L.edge, layer: front[0] }, (o) => w.cone({ ...o, r: 0.4, top: 2.6, n: 20 })); rod(b, 0.045, 0.12, { color: L.shell, layer: front[0] + 1 }, (o) => w.cone({ ...o, r: 2.6, top: 7, n: 24 })); rod(b, 0.12, 0.4, { color: L.wood, gloss: 0.3, layer: front[0] + 2 }, (o) => w.extrude({ ...o, shape: Array.from({ length: 6 }, (_, n) => [7.4 * Math.cos((n * TAU) / 6), 7.4 * Math.sin((n * TAU) / 6)]) })); rod(b, 0.36, 0.44, { color: L.steel, gloss: 0.7, layer: front[0] + 3 }, (o) => w.cylinder({ ...o, r: 10.5, lines: 2 })); rod(b, 0.44, 0.95, { color: L.brass, gloss: 0.8, layer: front[0] + 4 }, (o) => w.lathe({ ...o, profile: [[7, 0], [7.2, 3], [8.6, o.h * 0.8], [9, o.h]], n: 28 }));
    const tz = top[2]; w.cylinder({ at: [top[0], top[1] - 9, tz - 5], axis: "y", r: 17, h: 18, color: L.brass, gloss: 0.8, layer: 60 }); w.paint([top[0], top[1] - 10, tz], () => {}); w.cylinder({ at: [top[0], top[1] - 11.5, tz - 5], axis: "y", r: 6.5, h: 3, color: L.steel, gloss: 0.6, layer: 61 }); w.cylinder({ at: [top[0], top[1], tz + 10], r: 6, h: 9, color: L.steel, gloss: 0.6, layer: 58 }); w.cylinder({ at: [top[0], top[1], tz + 18], r: 8, h: 30, lines: 2, color: shade(L.brass, -0.08), gloss: 0.6, layer: 59 });
    w.done();
  },
};
export default { name: "About", line: "How the drawings\nare made.", study, look, move: { length: LONG, seam: 0, at: "l", zoom: 1, shift: [0, 0] } };
