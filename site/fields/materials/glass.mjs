import { TAU, add, clamp, dist, hash, lerp, mod, phase, range, smooth, spread, upto } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { ball, crumb } from "./parts.mjs";
import { A, B, FLOWERS, LEVELS, PANES, PZ, RAYS, SIDE, SOIL, T, WALL, XC, cell, colors, garden, through, tint } from "./_glass.mjs";

const EV = 4.6, DEEP = 9, SHALLOW = 2.2, VIOLET = 1240 / 380; // energies in electronvolts, drawn 4.6 to one
const SUN = [XC - 196, 34], CUT = [-1500, XC];
const LIGHT = [-300, -262, -176, -96, -12, 74, 150, 282, 322]; // where nine rays from one flower meet the wall
const brick = (look, i) => mix(shade(look.clay, 0.12), shade(look.rubber, 0.08), hash(i, 41) * 0.75);

/** Bricks in a cut through the wall: one long one, then two ends, course by course. */
function courses(g, look, x0, x1, y0, y1) {
  g.with({ clip: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }, () => {
    g.rect(x0, y0, x1 - x0, y1 - y0, { fill: mix(look.concrete, look.cream, 0.4) });
    for (let j = Math.floor((y0 + 600) / 25); j < (y1 + 600) / 25; j++) { const y = -600 + j * 25, n = j % 2 ? 1 : 2; for (const k of range(n)) { const w = (x1 - x0 - 6 - (n - 1) * 5) / n, x = x0 + 3 + k * (w + 5); g.rect(x, y + 2, w, 21, { r: 1.5, fill: brick(look, j * 3 + k), stroke: look.edge, width: 0.9 }); range(9, (i) => g.circle([x + w * hash(i, j * 5 + k), y + 4 + 17 * hash(i, j * 5 + k + 90)], 0.7 + 1.1 * hash(i, 7), { fill: hash(i, j) > 0.5 ? shade(look.clay, -0.45) : mix(look.clay, look.cream, 0.5), alpha: 0.7 })); } }
  });
  g.line([[[x0, y0], [x0, y1]], [[x1, y0], [x1, y1]]], { stroke: look.edge, width: 1.5 });
}

export default {
  ask: "Why can you see through glass but not through a wall?",
  live: true, still: 3.5,
  opening: { turn: 0, sun: 0, cups: 0, fine: 0, rays: 0, wet: 0, hammer: 0, more: 0, rain: 0, mallet: 0 },
  frame: [-760, -330, 1060, 660], tall: [-262, -350, 524, 740],
  title: { at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.86] },
  beats: [
    { say: "Daylight from the garden goes straight through the glass. Next to it, the bricks let nothing through.", set: { turn: 1, sun: 1 }, frame: [-520, -330, 900, 690], tall: [-380, -340, 500, 700], at: "r", room: [0, 0, 1, 1] },
    { say: "Light stops when it gives its energy to an electron. In brick, some electrons sit in shallow cups, drawn far too big. One kick, and the light is used up.", set: { turn: 1, sun: 1, cups: 1 }, frame: [XC - 126, 172, 206, 134], tall: [XC - 78, 176, 156, 176], at: "r" },
    { say: "In glass the cups are almost three times too deep. Even violet light, which kicks the hardest of all the light we see, can't lift an electron out, so the light goes on.", set: { turn: 1, sun: 1, cups: 1 }, frame: [XC - 37.5, 141, 100, 62.5], tall: [XC - 36, 138, 72, 80], room: [0, 0, 1, 1], at: "r" },
    { say: "An edge can still turn some of it back. Break the glass, and at every crack some of the light bounces away.", set: { turn: 1, sun: 1, fine: 5, rays: 1 }, frame: [XC - 96, -58, 192, 112], tall: [XC - 56, -64, 112, 132], at: "bl" },
    { say: "Every piece is\nstill clear, and the\ngarden is gone.", size: "l", set: { fine: 5, hammer: 1 }, frame: [-306, -286, 690, 560], tall: [-262, -330, 524, 660], at: "r" },
    { say: "Pour water into the cracks. Light hardly notices the step from glass to water, so about half of the garden comes back.", set: { fine: 5, wet: 1 }, frame: [-290, -262, 640, 400], tall: [-250, -240, 330, 400], at: "l" },
    { say: "The whole pane has a front, a back and nothing in between. Almost no electron takes the light, no edge inside turns it aside, and the garden comes through in one piece.", set: { fine: 5, wet: 1 }, frame: [-60, -262, 640, 420], tall: [-110, -250, 360, 440], at: "r", room: [0, 0, 1, 1] },
  ],
  play: { say: "Drag the hammer down and lose the garden. Then get some of it back.", set: { mallet: 1 }, frame: [-290, -290, 700, 580], tall: [-250, -400, 556, 720], at: "l" },
  handles: [{ key: "more", min: 0, max: 5, label: "How finely the pane is broken", from: 8, value: (s) => (s.more < 0.5 ? "The pane is whole" : `${LEVELS[Math.round(s.more)].cells().length} pieces, and ${Math.round(100 * through(LEVELS[Math.round(s.more)].cracks, s.rain))} percent of the light comes straight through`), at: (s) => { const p = head(s.more); return [-p[0], p[1]]; }, drag: (p) => (p[1] + 190) / 76 }],
  buttons: [{ name: "water", label: "Pour water over it", from: 8, lasts: 2.2, set: { rain: 1 }, says: (s) => s.more < 0.5 ? "Water runs down the whole pane, and the garden looks the same" : `Water runs into the cracks, and ${Math.round(100 * through(LEVELS[Math.max(1, Math.round(s.more))].cracks, 1))} percent of the light comes straight through`, }],
  draw(g, s, env) {
    const { look, view, px } = env, t = env.t ?? 0, C = colors(look), th = s.turn * Math.PI / 2, c = Math.cos(th), q = Math.sin(th), flat = c < 0.02;
    const X = (x, z) => XC + (x - XC) * c - z * q, cut = lerp(CUT[0], CUT[1], phase(s.turn, 0, 0.92)), open = cut >= -A;
    const on = (z, f) => { if (!flat) g.with({ clip: [[X(cut, z), -2000], [X(2600, z) + 1, -2000], [X(2600, z) + 1, 2000], [X(cut, z), 2000]] }, () => g.with({ at: [XC * (1 - c) - z * q, 0], scale: [c, 1] }, f)); };
    g.flood(look.ground);
    // ---- the garden: all of it where the wall is cut away, the rest through the opening
    const right = X(A, WALL), left = open ? -4000 : X(-A, -WALL), side = X(cut, WALL), clip = [[[left, -B], [right, -B], [right, B], [left, B]], ...(s.turn > 0.001 ? [[[-4000, -2000], [side, -2000], [side, 2000], [-4000, 2000]]] : [])];
    const scene = () => { garden(g, look, X, { sky: 1 - phase(s.turn, 0.05, 0.6) }); if (s.turn > 0.02) { g.rect(-4000, SOIL, 4000 + side, 900, { fill: g.linear([0, SOIL], [0, SOIL + 90], [[0, mix(look.clay, look.carbon, 0.55)], [1, mix(look.clay, look.carbon, 0.8)]]) }).line([[-4000, SOIL], [side, SOIL]], { stroke: look.edge, width: 1.6 }); } };
    for (const k of clip) g.with({ clip: k }, scene);
    // ---- the wall on the far side of the opening, and the room's floor
    if (s.turn > 0.01) { g.poly([[X(A, WALL), -B], [X(A, -WALL), -B], [X(A, -WALL), B], [X(A, WALL), B]], { fill: g.linear([X(A, WALL), 0], [X(A, -WALL), 0], [[0, shade(look.ground, 0.22)], [1, shade(look.ground, -0.14)]]), stroke: look.edge, width: 1.2 }); const e = phase(s.turn, 0.4, 1), f = X(cut, -WALL); g.rect(f, SOIL + (1 - e) * 500, 3000, 900, { fill: shade(look.wood, -0.38) }).rect(f, SOIL + (1 - e) * 500, 3000, 13, { fill: look.wood, stroke: look.edge, width: 1.2 }); }
    // ---- a patch of plaster has come off the wall
    on(-WALL, () => {
      const P = [[-820, 128], [-700, 120], [-662, 146], [-604, 150], [-588, 186], [-540, 196], [-520, 240], [-470, 252], [-452, 296], [-404, 310], [-392, 420], [-820, 420]];
      if (!env.tall) { g.with({ clip: P }, () => { g.rect(-830, 100, 500, 330, { fill: mix(look.concrete, look.cream, 0.4) }); for (const j of range(13)) for (const i of range(9)) g.rect(-860 + i * 62 + (j % 2) * 31, 102 + j * 25, 57, 21, { r: 1.5, fill: brick(look, i + j * 13), stroke: look.edge, width: 0.9 }); g.line(P, { stroke: look.shadow, thick: 16, alpha: 0.35 }); }); g.line(P.slice(0, 11).map((p) => add(p, [0, 1.5])), { stroke: look.edge, width: 1.7 }).line(P.slice(0, 11).map((p) => add(p, [1.5, -2])), { stroke: shade(look.ground, 0.4), width: 2.2 }); }
      // the opening: the wall is thick, so its top and left side lie in shade
      g.line([[-A, B], [-A, -B], [A, -B], [A, B]], { stroke: look.edge, width: 1.6 });
    });
    // ---- the glass
    const lit = (i) => mix(look.glass, look.spark, 0.45 + 0.5 * i);
    on(-PZ, () => {
      for (const [k, [x, y, w, h]] of PANES.entries()) {
        const box = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fine = k ? s.more : s.fine, soak = k ? s.rain : s.wet, dx = k ? PANES[1][0] - PANES[0][0] : 0, broken = fine > 0.001;
        g.with({ clip: box }, () => {
          if (broken && s.turn < 0.98) {
            g.with({ at: [dx, 0] }, () => { const now = Math.min(5, Math.ceil(fine)), f = fine - (now - 1), hitOf = (L) => (k ? [PANES[0][0] + PANES[0][2] - 26, L.hitAt[1]] : L.hitAt);
            for (const n of now > 1 ? [now - 1, now] : [now]) {
              const L = LEVELS[n], reach = n < now ? 9999 : smooth(f * 1.02) * 540, front = -230 + soak * 480;
              for (const cl of L.cells()) {
                const a = clamp((reach - dist(cl.p, hitOf(L))) / 34); if (a <= 0) continue; if (n < now && f > 0 && clamp((smooth(f * 1.02) * 540 - dist(cl.p, hitOf(LEVELS[now]))) / 34) >= 1) continue;
                const m = cell(cl, n), wet = soak > 0 ? smooth((front + 26 * Math.sin(cl.p[0] / 23) - cl.p[1]) / 40) : 0, d = clamp(through(L.cracks, wet) * lerp(m.dull, 1, 0.3 + 0.4 * wet)), off = m.off.map((v) => v * (1 - 0.72 * wet));
                if (n < 3) g.with({ clip: cl.shape, alpha: a }, () => { const b = cl.shape.reduce((o, v) => [Math.min(o[0], v[0]), Math.min(o[1], v[1]), Math.max(o[2], v[0]), Math.max(o[3], v[1])], [1e9, 1e9, -1e9, -1e9]); g.with({ at: off }, () => garden(g, look, (u) => u - dx, { box: [b[0] - off[0], b[1] - off[1], b[2] - off[0], b[3] - off[1]] })); g.poly(cl.shape, { fill: lit(m.lum), alpha: 0.95 * (1 - d) }); });
                else g.poly(cl.shape, { fill: mix(lit(m.lum), tint(look, add(add(cl.p, off, -1), [dx, 0])), d), alpha: a });
                g.poly(cl.shape, { stroke: mix(look.edge, look.bottle, 0.6), width: 0.8, alpha: a * lerp(0.62, 0.24, wet) });
                if (n < 3) g.line(cl.shape.slice(0, 3).map((v) => add(v, [1.2, 1.2])), { stroke: look.spark, width: 1.9, alpha: a * (1 - 0.7 * wet) });
              }
            }
            });
          }
          if (soak > 0.001 && soak < 0.999) { const y0 = -230 + soak * 480, p = range(24, (i) => [x + (i * w) / 23, y0 + 26 * Math.sin((x + (i * w) / 23) / 23)]); g.poly([...p, ...p.map((v) => add(v, [0, -30])).reverse()], { fill: g.linear([0, y0 - 40], [0, y0 + 20], [[0, alpha(look.water, 0)], [1, alpha(look.water, 0.6)]]) }).line(p, { stroke: look.spark, width: 1.6, alpha: 0.8 }); }
          // on a whole pane the water leaves a few drops behind, and the garden looks the same
          if (!broken && soak > 0) for (let i = 0; i < 34; i++) { const p = [x + 8 + (w - 16) * hash(i, 1), y + 8 + (h - 16) * hash(i, 2)], r = 1.6 + 2.6 * hash(i, 3); if (p[1] < -250 + soak * 500) g.circle(p, r, { fill: alpha(look.water, 0.5), stroke: look.spark, width: 0.9 }).circle([p[0] - r * 0.3, p[1] - r * 0.35], r * 0.28, { fill: look.spark }); }
          // clear glass is seen by the room's light sliding across it
          for (const [u, v, a] of [[0.2, 0.17, 0.2], [0.44, 0.04, 0.24], [0.86, 0.1, 0.12]]) g.poly([[x + w * u + 90, y], [x + w * (u + v) + 90, y], [x + w * (u + v) - 90, y + h], [x + w * u - 90, y + h]], { fill: look.glass, alpha: a * (broken ? clamp(1 - fine) : 1) });
          g.line([[x, y + 5], [x + w, y + 5]], { stroke: look.bottle, thick: 9, alpha: 0.26 }).line([[x + 5, y], [x + 5, y + h]], { stroke: look.bottle, thick: 9, alpha: 0.2 });
        });
      }
    });
    // ---- the wooden frame
    on(-PZ - T / 2, () => {
      const wood = (x, y, w, h, up) => { g.rect(x, y, w, h, { fill: up ? g.linear([x, 0], [x + w, 0], [[0, shade(look.wood, 0.32)], [0.5, look.wood], [1, shade(look.wood, -0.3)]]) : g.linear([0, y], [0, y + h], [[0, shade(look.wood, 0.34)], [0.5, look.wood], [1, shade(look.wood, -0.3)]]), stroke: look.edge, width: 1.3 }); g.line([0.3, 0.62].map((k) => (up ? [[x + w * k, y + 6], [x + w * (k + 0.06), y + h - 8]] : [[x + 6, y + h * k], [x + w - 8, y + h * (k + 0.05)]])), { stroke: shade(look.wood, -0.35), width: 0.8, alpha: 0.6 }); };
      wood(-A + 2, -B + 2, 2 * A - 4, 25, 0); wood(-A + 2, B - 27, 2 * A - 4, 25, 0); wood(-A + 2, -B + 27, 24, 2 * B - 54, 1); wood(A - 26, -B + 27, 24, 2 * B - 54, 1); wood(-14, -B + 27, 28, 2 * B - 54, 1);
      g.poly([[-A, -B], [A, -B], [A, -B + 17], [-A + 12, -B + 17], [-A + 12, B], [-A, B]], { fill: look.edge, alpha: 0.34 }); // shade of the wall
      const y = 8; g.rect(-9, y, 11, 34, { r: 4, fill: look.steel, stroke: look.edge, width: 1.2 }).line([[-3.5, y + 17], [-3.5, y + 54]], { stroke: look.edge, thick: 9.5, cap: "round" }).line([[-3.5, y + 17], [-3.5, y + 54]], { stroke: shade(look.steel, 0.25), thick: 6.5, cap: "round" });
    });
    on(-WALL, () => { g.poly([[-A - 14, B + 22], [A + 14, B + 22], [A + 4, B + 44], [-A + 6, B + 44]], { fill: look.shadow, alpha: 0.5 }); g.rect(-A - 18, B - 2, 2 * A + 36, 24, { r: 2, fill: g.linear([0, B], [0, B + 22], [[0, mix(look.concrete, look.cream, 0.7)], [0.35, mix(look.concrete, look.cream, 0.35)], [1, shade(look.concrete, -0.1)]]), stroke: look.edge, width: 1.4 }); });
    // ---- the cut: bricks above and below, the pane on its edge between them
    if (s.turn > 0.02) {
      const a = X(cut, WALL), b = X(cut, -WALL);
      if (!open) courses(g, look, a, b, -700, 700);
      else {
        const h = B * phase(cut, -A, -A + 70); courses(g, look, a, b, -700, -h); courses(g, look, a, b, h, 700);
        const m = (a + b) / 2 + PZ * q, w = (T / 2) * q;
        if (h >= B - 1) for (const y of [-B, B - 25]) { g.rect(m - w - 7 * q, y, 2 * w + 14 * q, 25, { fill: look.wood, stroke: look.edge, width: 1.4 }); g.with({ clip: [[m - w - 7, y], [m + w + 7, y], [m + w + 7, y + 25], [m - w - 7, y + 25]] }, () => range(5, (i) => g.arc([m - 10, y + 44], 16 + i * 7.5, -2.6, -0.4, { stroke: shade(look.wood, -0.36), width: 0.9 }))); }
        const e = Math.min(h, 215), G = [[m - w, -e], [m + w, -e], [m + w, e], [m - w, e]];
        g.poly(G, { fill: g.linear([m - w, 0], [m + w, 0], [[0, mix(look.glass, look.spark, 0.25)], [0.5, mix(look.glass, look.ground, 0.35)], [1, mix(look.glass, look.bottle, 0.3)]]), stroke: look.edge, width: 1.5 }); g.line([[m - w + 3, 5 - e], [m - w + 3, e - 5]], { stroke: look.spark, width: 1.4, alpha: 0.6 });
        if (s.fine > 0.01) { const reach = smooth(s.fine / 5) * 330; g.with({ clip: G }, () => g.with({ at: [m, 0], scale: [q, 1] }, () => { for (const cl of SIDE) { const k = clamp((reach - Math.hypot(cl.p[0] - T / 2, cl.p[1])) / 30); if (k > 0) crumb(g, look, cl, { free: 0.62 * k, alpha: k }); } })); }
        g.rect(m + w + 7 * q, B - 3, b - m - w + 13 * q, 13, { r: 2, fill: mix(look.concrete, look.cream, 0.3), stroke: look.edge, width: 1.3 });
        // ---- daylight, from one flower
        if (s.sun > 0.01 && s.turn > 0.9) {
          const S = SUN, gone = 1 - clamp(s.cups + s.rays);
          if (gone > 0.01) for (const [i, y] of LIGHT.entries()) {
            const goes = Math.abs(y) < 215, hitX = goes ? m - w : a, y1 = goes ? y : S[1] + ((y - S[1]) * (a - S[0])) / (m - w - S[0]), slope = (y1 - S[1]) / (hitX - S[0]), si = Math.sin(Math.atan(slope)) / 1.5, dy = T * Math.tan(Math.asin(si)), k = phase(s.sun, 0.02 * i, 0.55 + 0.05 * i);
            const pts = goes ? [S, [hitX, y1], [m + w, y1 + dy], [m + w + 420, y1 + dy + 420 * slope]] : [S, [hitX, y1]], p = upto(pts, k), o = { cap: "butt", join: "round", alpha: gone };
            g.line(p, { stroke: look.edge, thick: 6.4, ...o, alpha: 0.55 * gone }).line(p, { stroke: C.sun, thick: 4.6, ...o }).line(p, { stroke: look.edge, thick: 1.4, dash: [7, 19], dashAt: -t * 52, ...o, alpha: 0.6 * gone });
            if (!goes) g.glow([hitX, y1], 26, C.sun, 0.8 * k * gone);
          }
        }
        if (s.cups > 0.01) cups(g, look, { a, b, m, w, t, k: s.cups, C });
        // ---- the same light in broken glass, each ray followed through the pieces
        if (s.rays > 0.01) RAYS.forEach((r, i) => { const k = phase(s.rays, 0.3 + 0.03 * i, 0.9 + 0.02 * i), p = upto(r, k).map((v) => add(v, [m, 0])); if (p.length > 1) g.line(p, { stroke: look.edge, thick: 1.9, join: "round", alpha: 0.75 }).line(p, { stroke: C.sun, thick: 1.15, join: "round" }).line(p, { stroke: look.edge, thick: 0.4, dash: [2.4, 6], dashAt: -t * 14, alpha: 0.6 }); });
      }
    }
    // ---- the hammer
    for (const [on, fine, side] of [[s.hammer, s.fine, 1], [s.mallet, s.more, -1]]) if (on > 0.001) { const p = head(fine), r = swing(fine); g.with({ scale: [side, 1] }, () => g.with({ at: [p[0] - 420 * (1 - smooth(on)), p[1]], rot: r }, () => {
      g.poly([[-40, 13], [-26, 13], [-20, 90], [-26, 330], [-46, 330], [-48, 90]], { fill: g.linear([-48, 0], [-20, 0], [[0, shade(look.wood, 0.35)], [0.5, look.wood], [1, shade(look.wood, -0.34)]]), stroke: look.edge, width: 1.4 }).line([[[-36, 24], [-40, 320]], [[-30, 40], [-32, 300]]], { stroke: shade(look.wood, -0.4), width: 0.8, alpha: 0.7 });
      g.poly([[-86, -5], [-54, -15], [-14, -15], [-10, -11], [-10, 11], [-14, 15], [-54, 15], [-86, 7]], { fill: g.linear([0, -15], [0, 15], [[0, shade(look.steel, 0.5)], [0.3, shade(look.steel, 0.15)], [0.55, shade(look.steel, -0.45)], [1, shade(look.steel, -0.1)]]), stroke: look.edge, width: 1.5 });
      g.rect(-10, -17, 10, 34, { r: 2.5, fill: g.linear([0, -17], [0, 17], [[0, shade(look.steel, 0.65)], [0.4, look.steel], [0.6, shade(look.steel, -0.5)], [1, look.steel]]), stroke: look.edge, width: 1.5 }); })); }
  },
  notes: {
    answer: "Light stops when an electron takes its energy, and in glass nearly every electron needs far more than visible light can give. Glass is also one piece all through, with no edges inside to send light astray. A brick has electrons that take light and millions of grains that scatter it.",
    meet: [["Snow", "Every flake is clear ice. The drift is white because light meets thousands of faces in it."], ["Frosted glass", "Only its surface is rough. Stick clear tape on it, or wet it, and you can see through that spot."], ["Beer foam", "Clear gold beer and clear air make white foam, because each bubble adds two more edges."], ["Sunburn", "Window glass does stop most of the light that burns skin. A trace of iron in it has shallower cups, and they catch that light. Pure glass lets it through. Other rays that harm skin more slowly do get through window glass."]],
    number: ["4%", "The part of the light that bounces off each face of a windowpane. From a bright room at night, it is enough to show you yourself."],
    wrong: ["Glass is a slow liquid, and that is why old windows are thicker at the bottom.", "Glass is solid. Old panes were made uneven, and many were put in with the thick edge down."],
    about: { name: "Transparency and translucency", wiki: "https://en.wikipedia.org/wiki/Transparency_and_translucency" }, see: ["optics/refraction", "geology/igneous-rock"],
  },
};

// The hammer comes down once for each step, and lifts between them
const lift = (n) => Math.abs(Math.sin(Math.PI * clamp(n, 0, 5))), head = (n) => [PANES[0][0] + 24 - 34 * lift(n) - (n < 0.5 ? 34 * (1 - lift(n)) : 0), -190 + 76 * n], swing = (n) => 0.42 - 0.3 * lift(n);

/** Electrons in their cups. How deep a cup is, and how high the light kicks, are drawn from the energies. */
function cups(g, look, { a, b, m, w, t, k, C }) {
  const violet = wavelength(400), up = VIOLET * EV, cup = (x, y, wide, deep) => { const p = [[x - wide / 2 - 2.6, y], [x - wide / 2, y + 0.4], [x - wide / 2, y + deep - 3.4], ...range(17, (i) => [x - (wide / 2) * Math.cos((i / 16) * Math.PI), y + deep - 3.4 + 3.4 * Math.sin((i / 16) * Math.PI)]), [x + wide / 2, y + deep - 3.4], [x + wide / 2, y + 0.4], [x + wide / 2 + 2.6, y]]; g.poly(p, { fill: look.edge, alpha: 0.26 * k }).line(p, { stroke: look.edge, thick: 1.35, cap: "round", join: "round", alpha: k }).line(p.map((v) => add(v, [-0.2, -0.24])), { stroke: mix(look.steel, look.cream, 0.5), thick: 0.6, cap: "round", join: "round", alpha: k }); };
  const R = 2.7, el = (p, lit) => { g.circle(p, R * 1.12, { fill: look.edge, alpha: k }); ball(g, look, p, R, look.tin, { lit, alpha: k }); };
  const wave = (x, y, from, to, size) => { if (size <= 0.02) return; const pts = range(65, (i) => { const u = i / 64, q = x - 15 + 30 * u; return [q, y + 3.3 * size * Math.sin(((q - t * 30) / 5) * TAU * 0.8) * Math.sin(u * Math.PI) ** 1.4]; }).filter((p) => p[0] > from && p[0] < to); if (pts.length > 1) g.line(pts, { stroke: look.edge, thick: 2.5, cap: "round", join: "round", alpha: k }).line(pts, { stroke: violet, thick: 1.6, cap: "round", join: "round", alpha: k }); };
  // glass: light passes, and each electron hops and drops back
  for (const [j, y0] of [148, 0].slice(0, 1).entries()) { const P = 4, run = 190, x = m - 85 + mod(t / P + j * 0.5, 1) * run, y = y0 + DEEP * EV - 9; for (const cx of [m - 9.4, m + 9.4]) { cup(cx, y0 + 6, 13, DEEP * EV); el([cx, y0 + 6 + DEEP * EV - R - 1 - up * Math.exp(-(((x - cx) / 7.5) ** 2))], Math.exp(-(((x - cx) / 7.5) ** 2))); } const fade = clamp((x - m + 85) / 14) * clamp((m + 105 - x) / 14); wave(x, y, -1e9, 1e9, fade); }
  // brick: the first electron takes it all, climbs out, and falls back in warm
  for (const [j, y0] of [256, 281].entries()) { const P = 4, u = mod(t / P + 0.3 + j * 0.7, 1), x0 = a + 15, x = x0 - 70 + (u / 0.32) * 70; range(5, (i) => cup(x0 + i * 22.5, y0, 13, SHALLOW * EV + 2)); const rest = y0 + SHALLOW * EV + 2 - R - 1, f = u - 0.32, jump = f < 0 ? 0 : f < 0.12 ? smooth(f / 0.12) : f < 0.46 ? 1 : f < 0.56 ? 1 - smooth((f - 0.46) / 0.1) : 0, high = jump * (rest - y0 + R + 0.6) + (f > 0 && f < 0.12 ? 4 * Math.sin((f / 0.12) * Math.PI) : 0);
    range(4, (i) => el([x0 + (i + 1) * 22.5, rest], 0)); if (f > 0.44) g.glow([x0, rest], 14, look.fire, k * smooth((f - 0.44) / 0.1) * (1 - smooth((f - 0.56) / 0.1))); el([x0 + 11.2 * smooth(jump * 1.6 - 0.6), rest - high], jump); if (f < 0.03) wave(x, y0 + 5, -1e9, x0 - 3, clamp(u / 0.08)); }
}
