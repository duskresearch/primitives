// One block of gray mudstone, squeezed from the sides at constant volume and heated, never melted.
// Everything follows one number, g. The flakes turn exactly as lines drawn in the rock would (the March model): tan(new) = tan(old) × height stretch ÷ width stretch.
import { clamp, hash, lerp, phase, range, spread, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { flank, fossil, push, rockColor, roof, under } from "./parts.mjs";

const W0 = 620, H0 = 230, D0 = 120, BASE = 200, LEANX = 0.42, LEANY = 0.36;
const SHELL = [-128, 116, 74];                                  // where the shell lies in the unsqueezed rock, and its size
const squeeze = (g) => 0.86 * g - 0.16 * g * g;                 // how much narrower the block is
const size = (g) => { const k = 1 - squeeze(g); return { sx: k, sy: k ** -0.6, W: W0 * k, H: H0 * k ** -0.6, D: D0 * k ** -0.4 }; }; // width × height × depth never changes
const degrees = (g) => 40 + 710 * g ** 1.9;                     // hotter as it is squeezed: slate from about 200 °C, gneiss at 650 °C
const sorted = (g) => phase(g, 0.77, 0.92), grown = (g) => phase(g, 0.6, 0.79), melted = (g) => phase(g, 0.93, 1);
const name = (g) => (g < 0.46 ? "mudstone" : g < 0.69 ? "slate" : g < 0.86 ? "schist" : g < 0.932 ? "gneiss" : "starting to melt");

const STRIPES = (() => { const L = []; let x = -W0 / 2 - 6; for (let i = 0; i < 15 && x < W0 / 2 + 20; i++) { const w = i % 3 === 1 ? 5 + 3 * hash(i, 4) : 13 + 9 * hash(i, 4); x += w; L.push({ x, w, a: hash(i, 5) * TAU }); x += w + 13 + 17 * hash(i, 6); } return L; })();
/** Reach of the shell's outer whorl in a direction, so the flakes can lie right up against it. */
const whorl = (dx, dy) => { const u = (((0.5 - Math.atan2(dy, dx)) / TAU) % 1 + 1) % 1; return SHELL[2] * 0.96 * Math.exp(-0.42 * u * TAU * 0.36); };
const FLAKES = (() => { const L = [], nx = 56, ny = 20; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * 71 + i, x = ((i + (j % 2 ? 0.75 : 0.25) + 0.7 * spread(k, 1)) / nx - 0.5) * (W0 + 40), h = ((j + 0.5 + 0.7 * spread(k, 2)) / ny) * (H0 + 8) - 4; L.push({ x, h, th: hash(k, 6) * Math.PI, len: 17 + 13 * hash(k, 7), fat: 3.6 + 2.6 * hash(k, 8), tone: Math.floor(hash(k, 9) * 4), last: hash(k, 10) < 0.52, near: STRIPES.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)), shell: Math.hypot(x - SHELL[0], h - SHELL[1]) < whorl(x - SHELL[0], SHELL[1] - h) + 11 }); }
  const one = L.reduce((a, b) => (Math.hypot(b.x - 92, b.h - 116) < Math.hypot(a.x - 92, a.h - 116) ? b : a)); Object.assign(one, { th: 0.7, len: 36, fat: 5, one: true, last: false }); return [...L.filter((f) => f !== one && Math.hypot(f.x - one.x, f.h - one.h) > 11).sort((a, b) => hash(a.x, 77) - hash(b.x, 77)), one]; })();
const HEX = [[1, 0.1], [0.56, 1], [-0.44, 1], [-1, 0.12], [-0.54, -1], [0.48, -1]];
const PALE = range(520, (k) => ({ x: (hash(k, 21) - 0.5) * W0, h: hash(k, 22) * H0, r: 7 + 9 * hash(k, 23), tone: k % 3, turn: hash(k, 24) })).filter((q) => STRIPES.every((b) => Math.abs(b.x - q.x) > b.w + 3));

/** Where a place in the unsqueezed rock is now. Stripes ripple, because the rock creeps unevenly. */
const mapper = (g) => { const z = size(g), a = 21 * sorted(g); return (x, h) => { const X = x * z.sx, H = h * z.sy; return [X + a * (Math.sin(H / 74 + X / 120 + 0.6) + 0.45 * Math.sin(H / 33 + X / 60 + 2)), BASE - H]; }; };

export default {
  ask: "How can solid rock turn into a different rock without melting?",
  opening: { g: 0, split: 0, cool: 0, push: 0, tag: 0 },
  frame: [-350, -120, 730, 350], tall: [-325, -260, 690, 500],
  title: { set: { g: 0.92, cool: 1 }, frame: [-108, -316, 300, 425], tall: [-112, -318, 306, 430], at: "l", room: [0.57, 0.1, 1, 1.02] },
  beats: [
    { say: "This striped rock began as gray mud on the bottom of a sea. The mud set into mudstone, with a shell buried in it.", set: {}, frame: [-335, -80, 700, 310], tall: [-222, -150, 344, 400], at: "tl" },
    { say: "Very close up, the mud is tiny flakes of clay, lying every which way. Keep an eye on the blue-green one.", set: {}, frame: [34, 44, 118, 76], tall: [54, 22, 76, 118], at: "bl", flood: "basalt" },
    { say: "Now the ground pushes in from the left and the right. It is hotter down here than an oven baking bread, so the rock gives without cracking, and the flakes swing around until their flat sides face the push.", set: { g: 0.62 }, frame: [-8, -14, 118, 76], tall: [12, -40, 74, 116], at: "br", flood: "basalt" },
    { say: "The round shell is an oval now, and nothing has melted.", size: "l", set: { g: 0.62, push: 1 }, frame: [-335, -205, 690, 420], tall: [-215, -230, 465, 500], at: "r", room: [0.02, 0.08, 0.585, 0.95] },
    { say: "Tap its edge and it splits along the flakes into thin flat sheets. This is slate, the stone of old roofs and blackboards.", set: { g: 0.62, split: 1 }, frame: [-168, -200, 590, 425], tall: [-116, -240, 480, 490], at: "l" },
    { say: "Hotter still, about 500 °C. Atoms can now creep from one flake to the next, though the rock stays solid. Small flakes shrink away, big ones grow, and the rock glitters. This is schist.", set: { g: 0.78 }, frame: [-80, -66, 172, 112], tall: [-32, -80, 112, 172], at: "bl", flood: "basalt" },
    { say: "At about 650 °C the light and dark minerals part into stripes. This is gneiss. The push lined its crystals up, the heat let them move, and it was solid all the way.", set: { g: 0.92, push: 1 }, frame: [-322, -318, 700, 545], tall: [-165, -345, 380, 590], at: "l" },
  ],
  play: { say: "Push the end of the block in, and it gets hotter as well. Find the point where it stops being solid.", at: "l", set: { g: 0.5, push: 1, tag: 1, split: 0, cool: 0 }, frame: [-325, -345, 690, 600], tall: [-215, -330, 580, 620] },
  handles: [{ key: "g", min: 0, max: 1, label: "How hard the rock is squeezed and heated", from: 8, value: (s) => { const n = name(s.g); return `${n[0].toUpperCase()}${n.slice(1)}, about ${Math.round(degrees(s.g) / 10) * 10} degrees Celsius, squeezed to ${Math.round(100 - 100 * squeeze(s.g))} percent of its width`; }, at: (s) => { const z = size(s.g); return [z.W / 2 + (z.D * LEANX) / 2, BASE - z.H / 2 - (z.D * LEANY) / 2]; } }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, z = size(s.g), heat = phase(s.g, 0.63, 1) * (1 - s.cool), top = BASE - z.H;
    if (heat > 0) g.glow([z.W * 0.05, BASE - z.H / 2], z.H * 1.05, look.lava, 0.34 * heat);
    if (s.push > 0) { const o = { stroke: look.soft, width: 1.2, dash: [5, 5], alpha: 0.75 * s.push }; g.line([[-W0 / 2, BASE], [-W0 / 2, BASE - H0], [-W0 / 2 + D0 * LEANX, BASE - H0 - D0 * LEANY], [W0 / 2 + D0 * LEANX, BASE - H0 - D0 * LEANY], [W0 / 2 + D0 * LEANX, BASE - D0 * LEANY], [W0 / 2, BASE]], o); }
    const sheets = s.split > 0.3 ? 6 : 0, thick = 15.4, x1 = z.W / 2, cut = x1 - sheets * thick;
    under(g, look, -x1, lerp(x1, cut + 4, phase(s.split, 0.42, 0.62)), BASE, z.D, 0.42);
    const art = plan(g, look, s, z, heat, env);
    piece(g, look, art, z, -x1, cut, 1);
    for (let i = 0; i < sheets; i++) { const a = cut + i * thick, k = phase(s.split, 0.42 + (5 - i) * 0.03, 0.82 + (5 - i) * 0.03), go = k * (env.tall ? 8 + 17 * (i + 1) : 10 + 24 * (i + 1)), lean = k * (0.012 + 0.016 * i), b = a + thick; g.with({ at: [b + go, BASE], rot: lean }, () => g.with({ at: [-b, -BASE] }, () => { g.with({ alpha: k * 0.8 }, () => g.shadow([b + 14, BASE], 34, 8, 0.6)); piece(g, look, art, z, a, b, clamp((s.split - 0.3) * 8)); })); }
    if (s.push > 0) { // each arrow is as long as the distance that side has moved
      const way = (W0 - z.W) / 2, mid = BASE - z.H / 2, r = [x1 + (z.D * LEANX) / 2, mid - (z.D * LEANY) / 2], o = { thick: 24, alpha: s.push }; push(g, look, [-x1 - way - 4, mid], [-x1 - 5, mid], o); push(g, look, [r[0] + way + 4, r[1]], [r[0] + 5, r[1]], o); }
    if (s.tag > 0) { const n = name(s.g); g.label(`${n[0].toUpperCase()}${n.slice(1)}, ${Math.round(degrees(s.g) / 10) * 10} °C`, [0, BASE + 34], { size: 23, anchor: "middle", color: look.ink, serif: true, alpha: s.tag }); }
  },
  notes: {
    answer: "Metamorphic rock is rock that heat and pressure have changed while it stayed solid. Deep underground, rock gets hot enough for atoms to creep from crystal to crystal. Squeezed at the same time, its flat minerals turn and grow in line with each other. That is how mudstone becomes slate, then schist, then striped gneiss.",
    meet: [
      ["Pool tables", "The flat bed under the cloth of a good table is slate, split along its lined-up flakes and ground smooth."],
      ["Marble statues", "Marble is limestone that was baked and squeezed. Its grains grew into each other, so it can be carved in any direction."],
      ["Squashed fossils", "Slate sometimes holds shells pressed into ovals. Geologists measure them to work out how far the rock was squeezed."],
      ["The oldest rock", "The Acasta gneiss in northern Canada is about 4 billion years old, and among the oldest rock ever found."],
    ],
    number: ["650 °C", "About where wet granite starts to melt. Dry rock can get hotter and stay solid. Once rock starts to melt, it is on its way to becoming igneous rock."],
    wrong: ["The rock melts and sets again in a new form.", "It stays solid. Once rock has melted and set again, it is igneous rock."],
    about: { name: "Metamorphic rock", wiki: "https://en.wikipedia.org/wiki/Metamorphic_rock" }, see: ["geology/fold", "geology/igneous-rock", "chemistry/crystal-lattice", "geology/subduction"],
  },
};

/** Everything inside the rock at this moment, worked out once and then painted into each piece of the block. */
function plan(g, look, s, z, heat, env) {
  const G = s.g, at = mapper(G), grow = grown(G), sort = sorted(G), see = env.view, mud = mix(look.slate, look.cream, 0.16), slate = rockColor(look, "slate"), k1 = phase(G, 0.15, 0.6), warm = (c, k = 1) => (heat ? mix(c, look.lava, 0.2 * heat * k) : c);
  const base = warm(mix(mix(mix(mud, slate, k1), mix(look.slate, look.rust, 0.34), grow), mix(look.cream, look.rust, 0.2), sort));
  const dim = [-0.2, 0.1, 0.3, -0.05], tones = range(4, (i) => warm(mix(mix(mix(shade(mud, dim[i]), shade(slate, dim[i]), k1), [shade(look.slate, -0.12), mix(look.slate, look.ice, 0.42), mix(look.slate, look.ice, 0.8), mix(look.rust, look.slate, 0.55)][i], grow), shade(mix(look.basalt, look.slate, 0.12), [-0.1, 0.16, 0.34, 0.04][i]), sort), 0.7));
  const list = [], across = phase(G, 0.25, 0.62);
  for (const f of FLAKES) {
    const c = at(sort ? lerp(f.x, f.near.x + clamp((f.x - f.near.x) / 26, -1, 1) * f.near.w * 0.62, sort) : f.x, f.h), th = Math.atan2(Math.sin(f.th) * z.sy, Math.cos(f.th) * z.sx), upright = Math.min(th, Math.PI - th), keep = f.one ? 1 : lerp(1, clamp((upright - 0.35) / 0.55), across); // a flake left lying along the push dissolves, and new rock grows on the upright ones
    const k = (f.last ? 1 - grow : 1 + 1.15 * grow - 0.95 * sort) * keep * (f.shell ? phase(grow, 0.15, 0.9) : 1), l = (f.len / 2) * k * (1 + 0.2 * across), w = (f.len / 2) * k * (0.26 + 0.05 * (f.fat - 3.6)) * lerp(1, 0.36, sort); if (l < 0.8 || c[0] < see[0] - 40 || c[0] > see[2] + 400 || c[1] < see[1] - 40 || c[1] > see[3] + 40) continue;
    const h2 = at(f.x, f.h + 6), h1 = at(f.x, f.h - 6), a = lerp(-th, f.th < Math.PI / 2 ? -Math.PI / 2 : -Math.PI / 2, sort * 0.85) + (sort ? Math.atan((h2[0] - h1[0]) / (h1[1] - h2[1])) : 0), u = [Math.cos(a), Math.sin(a)], n = u[0] * 0.6 - u[1] * 0.8 > 0 ? [-u[1], u[0]] : [u[1], -u[0]], q = (p, v) => [c[0] + u[0] * p * l + n[0] * v * w, c[1] + u[1] * p * l + n[1] * v * w];
    const F = HEX.map(([p, v]) => q(p, v)), e = 1.5 * k * (1 + 0.5 * grow), low = [0, 1, 2, 3].map((i) => F[i]), S = [...low, ...[...low].reverse().map((p) => [p[0] + n[0] * e, p[1] + n[1] * e])]; list.push({ c, l, one: f.one, tone: f.tone, F, S, T: (l * 2) / g.px > 60 ? [q(-0.62, -0.28), q(-0.2, -0.78), q(0.12, -0.78), q(-0.34, -0.1)] : null, glint: f.one ? 0 : grow * (1 - sort) * (hash(f.x, 91) < 0.4 ? 1 : 0), shine: [q(0.3, -0.72), q(0.52, -0.72), q(-0.08, 0.74), q(-0.3, 0.74)] }); // clay and mica both grow as six-sided plates
  }
  const stripes = sort > 0 ? STRIPES.map((b) => { const side = (d) => range(41, (i) => { const h = lerp(-8, H0 + 8, i / 40); return at(b.x + d * b.w * sort * (0.72 + 0.3 * Math.sin(h / 17 + b.a + d)), h); }); return [...side(-1), ...side(1).reverse()]; }) : [];
  const pale = sort > 0 ? PALE.map((q) => { const c = at(q.x, q.h), r = q.r * sort; return { t: q.tone, p: range(6, (i) => { const a = ((i + 0.4 * spread(i + q.x, 2)) / 6) * TAU; return [c[0] + r * 0.42 * Math.cos(a), c[1] + r * Math.sin(a)]; }) }; }) : [];
  const seams = melted(G) > 0 ? range(STRIPES.length - 1, (i) => { const x = (STRIPES[i].x + STRIPES[i].w + STRIPES[i + 1].x - STRIPES[i + 1].w) / 2, k = melted(G) * (0.6 + 0.6 * hash(i, 41)); const side = (d) => range(41, (j) => { const h = lerp(-4, H0 + 4, j / 40); return at(x + d * 8 * k * Math.max(0, 0.3 + 0.7 * Math.sin(h / 21 + i * 2)), h); }); return [...side(-1), ...side(1).reverse()]; }) : [];
  return { base, tones, list, stripes, pale, seams, sort, heat, G, shell: { at: [SHELL[0] * z.sx, BASE - SHELL[1] * z.sy], a: 1 - phase(grow, 0.2, 0.85) }, topAt: (x) => at(x, H0)[0], z };
}
/** One piece of the block between two upright cuts: its face, its top and its right side. ink: 0 hides the cuts. */
function piece(g, look, A, z, xa, xb, ink) {
  const top = BASE - z.H, face = [[xa, top], [xb, top], [xb, BASE], [xa, BASE]], dx = z.D * LEANX, dy = z.D * LEANY, E = { stroke: look.edge, width: 1.7, alpha: ink }, stripe = mix(look.basalt, look.lava, 0.12 * A.heat);
  roof(g, look, [[xa, top], [xb, top]], z.D, () => A.base); const lid = [[xa, top], [xb, top], [xb + dx, top - dy], [xa + dx, top - dy]];
  if (A.sort > 0) g.with({ clip: lid }, () => g.poly(STRIPES.map((b) => { const p = A.topAt(b.x - b.w * A.sort * 0.8), q = A.topAt(b.x + b.w * A.sort * 0.8); return [[p, top], [q, top], [q + dx, top - dy], [p + dx, top - dy]]; }), { fill: shade(stripe, 0.16) }));
  const side = A.sort > 0.5 ? A.base : A.base; flank(g, look, { x: xb, depth: z.D, bands: [[top, BASE, side]] });
  g.poly(lid, { ...E }).poly([[xb, top], [xb + dx, top - dy], [xb + dx, BASE - dy], [xb, BASE]], { ...E });
  g.poly(face, { fill: A.base, stroke: A.base, width: 0.8 });
  g.with({ clip: face }, () => {
    if (A.pale.length) for (let t = 0; t < 3; t++) g.poly(A.pale.filter((q) => q.t === t).map((q) => q.p), { fill: [look.cream, mix(look.cream, look.rust, 0.42), shade(look.cream, 0.4)][t], stroke: look.edge, width: 0.7, alpha: 0.9 });
    if (A.stripes.length) g.poly(A.stripes, { fill: stripe, stroke: look.edge, width: 1 });
    if (A.shell.a > 0 && xa < A.shell.at[0]) g.with({ at: A.shell.at, scale: [z.sx, z.sy] }, () => { fossil(g, look, "ammonite", [0, 0], SHELL[2], { alpha: A.shell.a, color: shade(look.cream, 0.05) }); });
    const thin = lerp(0.85, 0.3, A.sort); for (const f of A.list) { if (f.c[0] + f.l < xa || f.c[0] - f.l > xb) continue; const c = f.one ? look.quartz : A.tones[f.tone]; const o = { stroke: look.edge, width: f.one ? 1.7 : 1, alpha: f.one ? 1 : thin }; g.poly(f.S, { fill: shade(c, -0.42) }).poly(f.S, o).poly(f.F, { fill: c }); if (f.T) g.poly(f.T, { fill: shade(c, 0.6), alpha: 0.4 }); if (f.glint > 0.02) g.poly(f.shine, { fill: shade(look.ice, 0.35), alpha: 0.85 * f.glint }); g.poly(f.F, o); }
    if (A.seams.length) g.poly(A.seams, { stroke: look.lava, thick: 6, alpha: 0.35 }).poly(A.seams, { fill: mix(look.lava, look.ochre, 0.45), stroke: look.lava, width: 2 });
  });
  g.poly(face, E);
}
