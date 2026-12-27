import { add, clamp, cubic, hash, lerp, phase, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ball, crackPath, crumb, crumbs, force, gash, hot, temper } from "./parts.mjs";
import { FORKS, FRONT, LAID, PIECES, ROAD, car, gone, inside } from "./_tempered-glass.mjs";

// The front window is lifted out and turned on its edge at EX, where it is T thick and stands from Y0 to Y1.
const T = 30, UP = 400, Y0 = -187 - UP, Y1 = -4 - UP, EX = -146, L = EX - T / 2, HIT = -500, DEEP = 0.2113; // the squeeze ends 21 percent of the way in
const SIDE = crumbs({ box: [L, Y0, T, Y1 - Y0], size: 21, seed: 3 }), NICK = crackPath([L, HIT + 21.4], [L + 0.15 * T, HIT + 21.6], { seed: 4, rough: 0.5, step: 0.5 });
const BACK = 25, RISE = 0.4, FACE = crumbs({ box: [0, Y0, BACK, Y1 - Y0], size: 17, seed: 8 }).map((c) => { const to = ([z, y]) => [EX + T / 2 + z, y - RISE * z]; return { ...c, i: c.i + 60, p: to(c.p), shape: c.shape.map(to) }; }); // the side of the pane, going back

const tipX = (s) => L + T * s.deep;

export default {
  ask: "Why does a car window crumble instead of breaking into blades?",
  opening: { up: 0, turn: 0, ball: 0, heat: 0, cool: 0, stress: 0, nick: 0, point: 0, deep: -0.6, burst: 0, fall: 0, blade: 0, night: 0, fresh: 0 },
  frame: [-560, -330, 1120, 700], tall: [-330, -340, 660, 760],
  title: { at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.1, 1, 0.9], frame: [-896, -505, 1360, 850], tall: [-120, -420, 520, 800] },
  beats: [
    { say: "One window has been broken with a sharp point. A steel ball bounces off the other one.", set: { ball: 1 }, frame: [-650, -300, 720, 450], tall: [-300, -330, 420, 420], at: "l", room: [0, 0, 1, 1] },
    { say: "This glass was heated to about 620 °C, until it began to soften. Then cold air hit both sides, so the skin set hard while the middle was still soft.", set: { up: 1, turn: 1, heat: 1, cool: 0.42, night: 1 }, frame: [EX - 92, -556, 270, 112], tall: [EX - 70, -580, 140, 164], at: "r", flood: "night" },
    { say: "The middle cooled last. As it shrank, it pulled the skin tight together, and it has never let go.", set: { up: 1, turn: 1, cool: 1, stress: 1 }, frame: [EX - 24, -532, 84, 62], tall: [EX - 26, -556, 74, 100], at: "r" },
    { say: "A scratch in the skin goes nowhere. The squeeze pushes its two sides shut.", set: { up: 1, turn: 1, cool: 1, stress: 1, nick: 1 }, frame: [L - 25, HIT + 7, 47, 29], tall: [L - 10, HIT + 5, 27, 33], at: "l", room: [0, 0, 1, 1] },
    { say: "A fifth of the way in,\nthe squeeze ends.", size: "l", set: { up: 1, turn: 1, cool: 1, stress: 1, nick: 1, point: 1, deep: 0.19 }, frame: [EX - 60, -534, 104, 68], tall: [EX - 32, -544, 68, 84], at: "r" },
    { say: "One crack gets through to the stretched middle. The pull there splits it in two, then four, then thousands, at about 1,500 meters a second.", set: { up: 1, turn: 0, cool: 1, burst: 0.42, deep: 0.24, point: 1 }, frame: [-294, -604, 300, 214], tall: [-306, -625, 290, 380], at: "r" },
    { say: "Ordinary glass breaks into a few long blades. Here the pull was all through the middle, so the cracks went everywhere, and the pieces are small, with no long edges.", set: { up: 1, turn: 0, cool: 1, burst: 1, fall: 1, blade: 1 }, frame: [-474, 188, 474, 158], tall: [-330, 130, 260, 230], at: "tr", on: "resin" },
  ],
  play: { say: "Push the point in slowly. Nothing happens, and nothing, and then it does.", set: { fresh: 1, stress: 1, cool: 1, blade: 1, point: 1, deep: 0.02 }, frame: [EX - 76, -540, 122, 78], tall: [EX - 44, -556, 90, 112], at: "r" },
  handles: [{ key: "deep", min: -0.2, max: 0.72, label: "How deep the point is in the glass", from: 8, value: (s) => (s.deep <= 0 ? "The point is not touching the glass" : s.deep < DEEP ? `The point is ${Math.round(100 * s.deep)} percent of the way in, where the glass is squeezed ${Math.round(100 * temper(s.deep))} percent as hard as at its face` : "The point has reached the stretched middle, and the whole pane is in pieces"), at: (s, env) => [tipX(s) - (env?.tall ? 13 : 32), HIT] }],
  draw(g, s, env) {
    const { look, view, px } = env, burst = clamp((s.burst - 0.22) / 0.78), fall = clamp((s.fall - 0.4) / 0.6), low = view[3] > -300;
    g.flood(mix(look.ground, look.night, s.night));
    const lift = UP * smooth(s.up), th = (phase(s.turn, 0, 0.8) * Math.PI) / 2, c = Math.cos(th), q = Math.sin(th), face = ([x, y]) => [EX + (x - EX) * c, y - lift];
    // ---- the car, with one window already gone
    if (low) { inside(g, look); if (s.up < 0.02 && burst < 1) pane(); car(g, look); gone(g, look); }
    if (s.up >= 0.02) pane();
    if (s.fresh > 0.001) edge(1, 0, clamp((s.deep - DEEP) / 0.02), 0.55 * clamp((s.deep - 0.34) / 0.66)); // it all goes at once, wherever the hand stops
    /** The front window, face on or on its edge */
    function pane() {
      const F = FRONT, wide = clamp(c * 9), pen = { stroke: look.edge, width: 1.5, join: "round" }, reach = burst * 420, off = (p) => clamp((reach - 22 * (1 - burst) - Math.hypot(p[0] - EX, p[1] - (HIT + UP))) / 26);
      if (c > 0.02) g.with(fall > 0 ? {} : { at: [EX * (1 - c) + (T / 2) * q, -lift], scale: [c, 1], alpha: wide }, () => {
      if (fall < 0.5 && burst < 1) {
        if (fall > 0) return; g.with({ alpha: 1 - phase(burst, 0.34, 0.54) }, () => { g.poly(F, { fill: g.linear([F[0][0], F[1][1]], [F[4][0], F[0][1]], [[0, alpha(look.glass, 0.75)], [0.45, alpha(look.glass, 0.4)], [0.6, alpha(look.glass, 0.55)], [1, alpha(look.glass, 0.3)]]), ...pen });
        g.with({ clip: F }, () => { for (const [u, w, a] of [[-250, 42, 0.4], [-196, 9, 0.45], [-96, 24, 0.26]]) g.poly([[u + 78, -190], [u + w + 78, -190], [u + w - 20, 0], [u - 20, 0]], { fill: look.spark, alpha: a }); g.line([FRONT.slice(1, 5).map((p) => add(p, [0, 6]))], { stroke: look.bottle, thick: 7, alpha: 0.35 }); }); });
      }
      if (burst > 0) { // the cracks race out from one point, and then the pieces come down
        for (const p of PIECES) { const k = off(p.p); if (k <= 0) continue; const r = LAID.get(p), a = fall > 0 ? face(p.p) : p.p, wait = 0.3 * hash(p.i, 17) + 0.32 * clamp((r.at[1] - ROAD + 90) / -90 + 0.7), t = clamp((fall - wait * 0.7) / (1 - wait * 0.7)), y = Math.min(r.at[1], a[1] + (r.at[1] - a[1]) * (t / 0.92) ** 2); crumb(g, look, p, { at: [lerp(a[0], r.at[0], smooth(clamp(t * 1.08))), y], rot: r.rot * clamp(t * 1.08), free: 0.4 + 0.6 * clamp(fall * 6), alpha: k }); }
        if (burst < 0.5 && fall === 0) g.with({ clip: F }, () => FORKS.forEach((k) => { const u = clamp((reach * 1.22 - k.from) / (k.to - k.from)), p = k.pts.slice(0, 1 + Math.ceil(4 * u)).map((v) => [EX + v[0], HIT + UP + v[1]]); if (u > 0 && p.length > 1) g.line(p, { stroke: look.edge, thick: 2.3, alpha: clamp(u * 3) }).line(p, { stroke: look.spark, thick: 1.2, alpha: clamp(u * 3) }); }));
        if (burst < 1 && fall === 0) g.glow([EX, HIT + UP], 60, look.spark, 0.6 * (1 - burst));
      } });
      if (q > 0.02) edge(q, c, 0, 0);
    }
    function edge(q, c, burst, fall) { // on its edge, or on the way there: the front edge of the pane leans, so it leans too until it is turned
      const w = T * q, up = s.fresh > 0 ? UP : lift, y0 = Y0 + UP - up, y1 = Y1 + UP - up, x0 = EX - w / 2, low = (FRONT[0][0] - EX) * c, high = (FRONT[1][0] + 8 - EX) * c, X = (z) => x0 + w * z, lean = (low + high) / 2, box = [[X(0) + high, y0 + 6 * c], [X(1) + high, y0 + 6 * c], [X(1) + low, y1], [X(0) + low, y1]], pen = { stroke: look.edge, width: 1.6 };
      // the machine that blows cold air: a row of nozzles on each side
      const jets = c > 0.4 ? 0 : phase(s.heat, 0.72, 1) + (s.heat > 0 ? 0 : 0), gone = s.heat > 0 ? 1 - phase(s.heat, 0.62, 1) : 1;
      const warm = (z) => 620 * lerp(1, Math.cos(1.3 * (2 * z - 1)) * lerp(1, 0.86, phase(s.cool, 0.42, 1)), clamp(s.cool * 3)) * (1 - phase(s.cool, 0.45, 1));
      if (s.heat > 0 || (s.cool > 0 && s.cool < 1)) g.glow([EX, (y0 + y1) / 2], 105, look.fire, 0.55 * (1 - phase(s.cool, 0.3, 1)) * Math.max(s.heat, 0.01));
      if (burst < 1) {
        const go = BACK * smooth(s.stress) * clamp((q - 0.9) / 0.1), S = (z, y) => [X(1) + z * go, y - RISE * z * go]; if (go > 0.2) { // the pane is a thick slab: its side goes back into the page
          const side = [S(0, y0), S(1, y0), S(1, y1), S(0, y1)]; g.poly([[X(0), y0], S(0, y0), S(1, y0), [X(0) + go, y0 - RISE * go]], { fill: g.linear([X(0), 0], [X(1) + go, 0], [[0, mix(look.glass, look.bottle, 0.55)], [1, mix(look.glass, look.bottle, 0.25)]]), ...pen, alpha: 1 - burst }).poly(side, { fill: g.linear(S(0, 0), S(1, 0), [[0, mix(look.glass, look.bottle, 0.34)], [0.3, mix(look.glass, look.ground, 0.4)], [1, mix(look.glass, look.ground, 0.72)]]), alpha: 1 - burst });
          g.with({ clip: side, alpha: 1 - burst }, () => { for (const [y, h, a] of [[-590, 20, 0.5], [-562, 5, 0.55], [-512, 26, 0.42], [-478, 6, 0.55], [-440, 14, 0.45]]) g.poly([S(0, y + 26), S(1, y), S(1, y + h), S(0, y + h + 26)], { fill: look.spark, alpha: a }); }).poly(side, { ...pen, alpha: 1 - burst }).line([S(0.93, y0), S(0.93, y1)], { stroke: look.bottle, thick: 1.6, alpha: 0.6 * (1 - burst) }); }
        const cold = g.linear([X(0) + lean, 0], [X(1) + lean, 0], [[0, mix(look.glass, look.spark, 0.4)], [0.5, mix(look.glass, look.ground, 0.25)], [1, mix(look.glass, look.bottle, 0.2)]]); g.poly(box, { fill: cold });
        if (s.heat > 0.001) g.poly(box, { fill: g.linear([X(0) + lean, 0], [X(1) + lean, 0], range(17, (i) => { const f = hot(look, mix(look.glass, look.bottle, 0.4), warm(i / 16)); return [i / 16, f.color]; })), alpha: smooth(s.heat) });
        const calm = s.stress * (1 - clamp(burst * 5)); if (calm > 0) g.poly(box, { fill: g.linear([X(0) + lean, 0], [X(1) + lean, 0], range(25, (i) => { const f = temper(i / 24); return [i / 24, alpha(f > 0 ? look.squeeze : look.pull, (f > 0 ? 0.82 * f : -0.8 * f) * calm)]; })) });
        g.poly(box, pen).line([[X(0.03) + high, y0 + 7 * c + 1], [X(0.03) + low, y1 - 1]], { stroke: look.spark, width: 1.4, alpha: 0.6 });
        if (calm > 0.4 && q > 0.985) for (const m of range(4, (i) => HIT - 64 + i * 42.7)) for (const z of [0.06, 0.5, 0.94]) { const f = temper(z); for (const k of [-1, 1]) { const Lh = Math.abs(f) * 19 * lerp(0.6, 1, calm), a = phase(calm, 0.4, 0.75); force(g, look, { at: [X(z), m + k * (f > 0 ? 2.5 + Lh : 2.5)], dir: [0, f > 0 ? -k : k], size: Lh / 100, alpha: a, kind: f > 0 ? "squeeze" : "pull", wide: 3.1 }); } }
      }
      if (gone < 1) for (const side of [-1, 1]) for (const i of range(9)) { const y = y0 + 12 + i * 20 + 300 * gone, a = EX + side * (T / 2 + 32); g.poly([[a, y - 2.2], [a + side * 9, y - 4.4], [a + side * 62, y - 4.4], [a + side * 62, y + 4.4], [a + side * 9, y + 4.4], [a, y + 2.2]], { fill: g.linear([0, y - 4.4], [0, y + 4.4], [[0, shade(look.steel, 0.45)], [0.45, look.steel], [1, shade(look.steel, -0.55)]]), stroke: look.edge, width: 1.3 });
        for (const k of [-1, 0, 1]) g.line(cubic([a - side * 2, y + k * 1.2], [a - side * 14, y + k * 1.6], [EX + side * (T / 2 + 9), y + k * 2], [EX + side * (T / 2 + 2.5), y + k * (k ? 8 : 1)], 14), { stroke: look.glass, thick: 1.1, alpha: jets * (k ? 0.75 : 0.95), cap: "round" }); }
      if (s.nick > 0.01 && burst < 0.02 && q > 0.985) gash(g, look, NICK, { open: 1.15 * s.nick, taper: 1.2 });
      // ---- the point, and what happens when it gets through
      if (burst > 0) for (const p of [...FACE, ...SIDE]) { const k = clamp((burst * 200 - Math.abs(p.p[1] - HIT) + 8) / 24); if (k <= 0) continue; const t = Math.max(0, fall / 0.55 - 0.22 * hash(p.i, 5) - 0.3 * clamp((HIT + 90 - p.p[1]) / 200)), side = spread(p.i, 6); crumb(g, look, p, { at: [p.p[0] + side * 46 * t + (side > 0 ? 5 : -2) * t, p.p[1] + 190 * t * t], rot: side * 3 * t, free: 0.35 + 0.65 * clamp(t * 6), alpha: k }); }
      if (s.point > 0.001 && (s.fresh > 0 || q > 0.6)) { const x = tipX(s) - 180 * (1 - smooth(s.point)) - (s.fresh > 0 ? 0 : 460 * clamp((0.96 - q) / 0.36)); if (s.deep > 0 && burst < 0.9) g.glow([x, HIT], 9 + 24 * burst, look.spark, 0.75 * clamp(s.deep * 8)); point(g, look, [x, HIT]); }
    }
    // ---- a steel ball, thrown at the front window
    if (s.ball > 0.001 && s.up < 0.5) { const b = s.ball, hitAt = [-150, -92], out = clamp((b - 0.5) / 0.5), p = b < 0.5 ? [lerp(-420, hitAt[0], b * 2), lerp(260, hitAt[1], Math.sin(b * Math.PI))] : [hitAt[0] - 74 * out, hitAt[1] - 58 * out + 86 * out * out], r = 15 + 11 * (b < 0.5 ? (1 - 2 * b) * 2.4 : out), fade = 1 - phase(s.up, 0, 0.4);
      if (fade > 0) g.with({ at: [0, 500 * (1 - fade)] }, () => { g.with({ clip: FRONT }, () => g.ellipse([p[0] + 26 * out + 4, p[1] + 30 * out + 5], r * 0.95, r * 0.85, { fill: look.bottle, alpha: 0.32 })); if (b > 0.5) g.line(range(12, (i) => { const u = (out * i) / 11; return [hitAt[0] - 74 * u, hitAt[1] - 58 * u + 86 * u * u]; }), { stroke: look.edge, width: 1.6, dash: [2, 6], alpha: 0.7 }); g.circle(p, r * 1.04, { fill: look.edge }); ball(g, look, p, r, look.steel, { lit: 0.4 }); }); }
    // ---- a blade of ordinary glass, for comparison
    if (s.blade > 0.001) { const d = 420 * (1 - phase(s.blade, 0.55, 1)); for (const [x, y, rot, l, w] of [[-352, ROAD - 7, 0.1, 196, 26], [-338, ROAD - 34, 0.42, 150, 19]]) g.with({ at: [x - d, y], rot }, () => { const p = [[-l * 0.5, w * 0.32], [-l * 0.38, -w * 0.42], [l * 0.1, -w * 0.5], [l * 0.5, w * 0.1], [l * 0.12, w * 0.46]]; g.poly(p.map((v) => add(v, [2, 6])), { fill: look.edge, alpha: 0.4 }).poly(p, { fill: g.linear([0, -w / 2], [0, w / 2], [[0, mix(look.glass, look.spark, 0.5)], [0.5, look.glass], [1, mix(look.glass, look.bottle, 0.45)]]), stroke: look.edge, width: 1.6 }).poly([[-l * 0.38, -w * 0.42], [l * 0.1, -w * 0.5], [l * 0.5, w * 0.1], [l * 0.09, -w * 0.18], [-l * 0.33, -w * 0.12]], { fill: look.spark, alpha: 0.75 }).line([[-l * 0.33, -w * 0.12], [l * 0.09, -w * 0.18], [l * 0.5, w * 0.1]], { stroke: look.bottle, width: 1.1 }); }); }
  },
  notes: {
    answer: "Tempered glass is heated and then blown cold, so its skin sets first. The middle shrinks later and squeezes the skin tight. A small crack in the squeezed skin is held shut. Once one gets through to the stretched middle, it splits again and again, and the pane drops as small crumbs. They can still cut, but far less than blades.",
    meet: [["Windshields", "They are made another way. Two sheets with a plastic film between them crack but stay in one piece. Many newer cars have side windows like that too, and a rescue hammer can't break them."], ["Shower doors", "The edge is the weak place. A small knock there can bring down a door that survived harder ones in the middle."], ["Rescue hammers", "They have a steel point, because a small point gets through the skin and a flat hammer may bounce."], ["Glassworks", "It has to be cut and drilled before it is heated. Try it afterward, and the sheet goes to pieces."]],
    number: ["21%", "How far into the pane the squeeze reaches from each side. Everything between is being pulled."],
    about: { name: "Tempered glass", wiki: "https://en.wikipedia.org/wiki/Tempered_glass" }, see: ["architecture/arch", "materials/crack"],
  },
};

/** The steel point of a rescue hammer, its tip at p. */
function point(g, look, p) {
  g.with({ at: p }, () => {
    g.poly([[0, 0], [-17, -7.2], [-17, 7.2]], { fill: g.linear([0, -7], [0, 7], [[0, shade(look.steel, 0.7)], [0.35, shade(look.steel, 0.2)], [0.6, shade(look.steel, -0.5)], [1, shade(look.steel, -0.1)]]), stroke: look.edge, width: 1.5, join: "round" });
    g.rect(-27, -9.5, 10, 19, { r: 1.2, fill: g.linear([0, -9.5], [0, 9.5], [[0, shade(look.steel, 0.55)], [0.4, look.steel], [0.6, shade(look.steel, -0.45)], [1, look.steel]]), stroke: look.edge, width: 1.5 });
    g.poly([[-27, -13], [-58, -14], [-63, -10], [-63, 10], [-58, 14], [-50, 14], [-47, 26], [-48, 110], [-34, 110], [-33, 24], [-27, 13]], { fill: g.linear([-63, 0], [-27, 0], [[0, shade(look.fire, -0.3)], [0.4, look.fire], [1, shade(look.fire, -0.12)]]), stroke: look.edge, width: 1.6, join: "round" }).line([[-57, -9], [-32, -8.5]], { stroke: shade(look.fire, 0.6), width: 2.2, cap: "round" }).line(range(9, (i) => [[-46, 40 + i * 7], [-36, 40 + i * 7]]), { stroke: shade(look.fire, -0.5), width: 1.3 });
  });
}
