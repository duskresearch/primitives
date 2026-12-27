// One patch of film, 92 thousandths of a millimeter across, at true scale: one unit is a thousandth of a millimeter when s.z is 0.
// The page point 0,0 is the edge of one crystal. s.z zooms about it, in powers of e: 9.9 shows single atoms, -5.8 the whole strip.
// Whether a crystal holds a speck is counted, never drawn by hand: each takes in light by chance, and needs four atoms.
import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, part, phase, polar, range, TAU, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { filmPath, pencil, photo, shot, strip, tones } from "./parts.mjs";

const C = [-34, 22], R = 46, HERO = 1.25, STEP = 1.95, AT = 0.000289, NEAR = 9.9, FAR = -5.8;
const GULL = [C[0] - 2, C[1] + 5];
/** The gull, wings up in a glide, in thousandths of a millimeter from its middle. */
const PARTS = [
  through([[-41, 3], [-33, -8], [-24, -15.5], [-15, -14], [-7, -6], [0, -3.5], [7, -6], [15, -15], [25, -19.5], [34, -14], [42, -2], [33, -7.5], [25, -10.5], [17, -5.5], [9, 3.5], [0, 6.5], [-9, 3.5], [-16, -5], [-24, -7.5], [-33, -2.5]], 5, true),
  through([[-15, 9.5], [-7, 1], [2, -4], [9, -6], [13.5, -5.2], [18.5, -3.2], [13, -1.6], [9, 3], [2, 7], [-6, 8.4], [-13, 12.6]], 5, true),
];
const inside = (p, [x, y]) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
/** Every crystal: middle, size, outline, where its speck sits, the light that falls there, and the light it needs for four atoms. */
const make = (c, r, t, cut, i) => {
  const e = 0.52 * cut, out = [0, 1, 2].flatMap((k) => { const m = t + (k / 3) * TAU; return [polar(r, m - e, c), polar(r, m + e, c)]; }), q = [c[0] - GULL[0], c[1] - GULL[1]];
  const light = PARTS.some((p) => inside(p, q)) ? 0.55 : 9.2 - 0.02 * (c[1] - C[1]), need = -Math.log(range(4, (k) => 0.002 + 0.998 * hash(i, 11 + k)).reduce((a, b) => a * b, 1));
  const speck = polar(r * Math.cos(e), t, c), blob = range(11, (k) => polar(r * (0.86 + 0.34 * hash(i * 13 + k, 21)), t + (k / 11) * TAU, c)), knot = through(range(19, (k) => polar(r * 0.94 * Math.sqrt(hash(i * 31 + k, 22)), hash(i * 31 + k, 25) * TAU, c)), 5, true);
  return { i, c, r, out, inner: out.map((p) => [lerp(c[0], p[0], 0.74), lerp(c[1], p[1], 0.74)]), speck, light, need: i ? need : 2, blob, knot, tint: hash(i, 23), wash: hash(i, 24) };
};
const ALL = (() => {
  const H = [0, HERO * 0.866], L = [make(H, HERO, -Math.PI / 2, 1.007, 0)], ny = Math.ceil(R / (STEP * 0.866));
  for (let b = -ny; b <= ny; b++) for (let a = -26; a <= 26; a++) {
    const i = (b + 60) * 101 + a + 50, c = [C[0] + (a + (b & 1) / 2 + 0.32 * (hash(i, 1) - 0.5)) * STEP, C[1] + (b * 0.866 + 0.32 * (hash(i, 2) - 0.5)) * STEP];
    if (Math.hypot(c[0] - C[0], c[1] - C[1]) > R - 1 || Math.hypot(c[0] - H[0], c[1] - H[1]) < 2.15) continue; L.push(make(c, 0.92 + 0.34 * hash(i, 3), hash(i, 4) * TAU, 0.4 + 0.62 * hash(i, 5), i));
  }
  return L;
})();
const edgeOf = (s, y) => s.bath + 1.3 * Math.sin(y / 6.5) + 0.5 * Math.sin(y / 2.3 + 1);
/** The grip rides on the wet edge, and along the rim of the patch once the edge has passed it. */
const grip = (s) => { const far = clamp(s.bath - C[0], -R, R), y = C[1] + Math.min(26, Math.sqrt(R * R - far * far)), half = Math.sqrt(Math.max(0, R * R - (y - C[1]) ** 2)); return [C[0] + clamp(edgeOf(s, y) - C[0], -half, half), y]; };
const DIR = [0.47, 0.88];
/** A bit of light on its way to a point: a bright head with a tail behind it. u: 0 far off, 1 landed. */
function ray(g, to, u, long, size, look, a = 1) {
  if (u <= 0 || u >= 1 || a < 0.01) return; const d = 5.5 * long * (1 - u), h = [to[0] - DIR[0] * d, to[1] - DIR[1] * d], t = [h[0] - DIR[0] * long, h[1] - DIR[1] * long], k = a * clamp(u * 6);
  g.line([h, t], { stroke: g.linear(h, t, [[0, alpha(look.light, k)], [1, alpha(look.light, 0)]]), thick: size }).glow(h, size * 3.2, look.light, 0.8 * k); g.circle(h, size * 0.62, { fill: look.paper, alpha: k });
}

export default {
  ask: "An exposed film looks completely blank. So where is the picture?",
  opening: { z: 0, fall: 1, mark: 0, atoms: 0, show: 0, bath: -120, wet: 0, fix: 0, lit: 0, expo: 1, ring: 0, dim: 0 },
  frame: [-26, -13, 32, 25], tall: [-15, -13, 21, 30],
  title: { set: { bath: -33, wet: 1 }, frame: [-80, -20, 74, 66], tall: [-73, -25, 78, 92], at: "bl", room: [0.3, 0, 1, 1] },
  beats: [
    { say: "Light falls on a film. It is coated with flat crystals of silver salt, each about two thousandths of a millimeter across.", at: "r", set: { fall: 0.52, mark: 1, dim: 0.5 }, frame: [-22, -11, 30, 26], tall: [-15, -12, 21, 30] },
    { say: "Go in to the edge of one crystal. Silver and bromine sit in rows. A particle of light has struck, and knocked an electron loose.", at: "tr", set: { z: NEAR, atoms: 0.44, mark: 1, dim: 0.2 }, frame: [-46, -30, 92, 60], tall: [-30, -34, 60, 86] },
    { say: "The electron is caught at a step on the edge. A silver atom that lacks one electron, called an ion, drifts over to take it. Together they make one atom of silver metal.", at: "tl", set: { z: NEAR, atoms: 0.8, mark: 1 }, frame: [-20, -14, 42, 27], tall: [-15, -17, 31, 42] },
    { say: "It happens again and again. A speck of about four atoms is enough to last. The billions of others in this crystal have not changed.", at: "tl", set: { z: NEAR, atoms: 4, mark: 1 }, frame: [-30, -21, 60, 39], tall: [-20, -24, 42, 58] },
    { say: "Light has drawn a gull on this film, and nothing shows.", size: "l", at: "r", set: { atoms: 4 }, frame: [-80, -25, 102, 94], tall: [-66, -22, 62, 88] },
    { say: "Dim the film and mark every speck in gold. The bright sky left one in almost every crystal, the dark gull in none. This hidden picture is the latent image.", at: "r", set: { atoms: 4, show: 1, dim: 1 }, frame: [-82, -9, 95, 66], tall: [-81, -25, 94, 94] },
    { say: "A bath of developer starts work much sooner at a speck. From there it turns the whole crystal into black silver.", at: "r", set: { atoms: 4, show: 1, bath: 1, wet: 1 }, frame: [-13, 9, 25, 24], tall: [-10, 6, 20, 27] },
    { say: "Crystals without a speck stay as they were. A second bath, the fixer, washes them away and leaves clear film.", at: "l", set: { atoms: 4, bath: 60, fix: 1, lit: 1 }, frame: [-81, -25, 94, 94], tall: [-81, -25, 94, 94] },
    { say: "That patch was as wide as a hair. On the whole film its gull is a dot. Four atoms of silver are far too few to see, yet they tell the developer where light fell.", at: "bl", set: { z: FAR, atoms: 4, bath: 60, fix: 1, lit: 1, ring: 1 }, frame: [-60, -43, 160, 116], tall: [-34, -46, 84, 110] },
  ],
  play: { say: "Drag the developer across the film. Then lose the gull twice: once with too little light, and once with too much.", at: "r", set: { z: 0, fix: 0, lit: 0, ring: 0, bath: -24, wet: 1, show: 0, dim: 0, atoms: 4 }, frame: [-81, -25, 96, 94], tall: [-83, -26, 104, 100] },
  handles: [{ key: "bath", min: C[0] - 48, max: C[0] + 51, label: "How far the developer has reached", value: (s) => `The developer has crossed ${Math.round(100 * clamp((s.bath - C[0] + R) / (2 * R)))} percent of the patch${s.expo < 0.5 ? ". Hardly a crystal turns black" : s.expo > 4 ? ". Everything it touches turns black, the gull too" : s.bath > C[0] ? ". The gull stands pale in black silver" : ""}`, from: 10, keeps: true, at: grip }],
  choices: true, buttons: [
    { name: "less", label: "An eighth of the light", from: 10, lasts: 1, set: { expo: 0.125 }, says: "Hardly any crystal has a speck. The developer passes and the film stays pale" },
    { name: "right", label: "The right light", from: 10, lasts: 1, set: { expo: 1 }, says: "The sky turns black and the gull stays pale" },
    { name: "more", label: "Sixteen times the light", from: 10, lasts: 1, set: { expo: 16 }, says: "The gull's crystals have specks too. They turn black with the sky, and the gull is gone" },
  ],
  strip: [2, 4, 6, 8],
  draw(g, s, env) {
    const { look } = env, k = Math.exp(s.z), [vx0, vy0, vx1, vy1] = env.view, near = phase(s.z, -4.6, -2.2);
    g.flood(look.ground);
    if (s.z < -0.4) wholeFilm(g, s, env, k);
    if (near > 0.01) g.with({ scale: k, alpha: near }, () => {
      const px = g.px, view = [vx0 / k, vy0 / k, vx1 / k, vy1 / k], deep = phase(AT / px, 11, 20), big = phase(HERO / px, 14, 34), seen = ALL.filter((q) => q.c[0] + 1.6 > view[0] && q.c[0] - 1.6 < view[2] && q.c[1] + 1.6 > view[1] && q.c[1] - 1.6 < view[3]);
      const gel = mix(look.ground, look.dusk, 0.13), clear = mix(look.film, look.paper, 0.5), black = mix(look.edge, look.silver, 0.1), thread = mix(black, look.silver, 0.42), tone = (q) => mix(look.film, look.paper, 0.08 + 0.4 * q.tint);
      g.circle(C, R, { fill: mix(gel, clear, s.lit), stroke: mix(look.film, look.ground, 0.55), width: 1 });
      if (s.lit > 0.01) g.circle(C, R, { fill: g.radial([C[0] - 14, C[1] - 16], R * 1.5, [[0, alpha(look.paper, 0.55 * s.lit)], [1, alpha(look.paper, 0)]]) });
      // the developer: everything it has passed is wet
      if (s.wet > 0.01) { const y = range(41, (i) => C[1] - R + (i * R) / 20), e = y.map((v) => [clamp(edgeOf(s, v), C[0] - 60, C[0] + 60), v]); g.with({ clip: range(72, (i) => polar(R, (i / 72) * TAU, C)), alpha: s.wet }, () => g.poly([[C[0] - 70, C[1] - R], ...e, [C[0] - 70, C[1] + R]], { fill: alpha(look.sea, 0.5) })); }
      const state = seen.map((q) => { const got = q.light * s.expo, struck = got > q.need, d = struck ? part(edgeOf(s, q.c[1]) - q.c[0], 0.3, 6.5) : 0, there = struck ? 1 : 1 - phase(s.fix, q.wash * 0.55, q.wash * 0.55 + 0.45); return { q, struck, d, there, glow: clamp((got - q.need) / (0.12 * q.need) + 0.2) }; });
      // the tablets, small ones in a few batches, large ones with their thickness and bevels
      const still = state.filter((x) => x.d <= 0 && x.there > 0.99);
      if (big < 0.99) for (let b = 0; b < 5; b++) { const L = still.filter((x) => Math.min(4, Math.floor(x.q.tint * 5)) === b).map((x) => x.q.out); if (L.length) g.poly(L, { fill: mix(look.film, look.paper, 0.12 + 0.08 * b), stroke: look.edge, width: 0.8 }); }
      for (const x of state) {
        const { q, d, there } = x; if (there < 0.01 || d > 0.985) continue; const soft = d > 0 || there < 0.99, a = there * (1 - d ** 4); if (!soft && big < 0.01) continue;
        g.with({ alpha: soft ? a : big }, () => {
          if (big > 0.01) g.poly(q.out.map((p) => [p[0] + 0.07, p[1] + 0.15]), { fill: shade(look.film, -0.62), stroke: look.edge, width: 1 });
          g.poly(q.out, { fill: big > 0.01 ? g.linear(polar(q.r, -2.2, q.c), polar(q.r, 0.9, q.c), [[0, shade(tone(q), 0.24)], [1, shade(tone(q), -0.2)]]) : tone(q), stroke: look.edge, width: 0.8 + 0.5 * big });
          if (big > 0.01) g.poly(q.inner, { stroke: shade(tone(q), 0.45), width: 0.9, alpha: 0.75 * big });
        });
      }
      // closer still there is nothing to see for a long way down. Six-sided steps, each like the last, are there to carry the eye to the rows of atoms: a drawing device, not known structure
      const near1 = phase(HERO / px, 90, 260); if (near1 > 0.01) {
        const H = ALL[0], tones1 = [mix(look.film, look.dusk, 0.1), mix(look.film, look.paper, 0.32), mix(look.film, look.sea, 0.1)]; g.glow([0, 0], 150 * px, look.light, 0.34 * near1 * (1 - deep));
        for (let n = 1; n < 12; n++) { const q = 0.4 ** n, size = (H.r * q) / px, a1 = near1 * phase(size, 34, 130); if (a1 < 0.01) break; if (size > 40000) continue; const c1 = tones1[n % 3], p = H.out.map(([x, y]) => [x * q, y * q]), lip = p.map(([x, y]) => [x * 0.965, y * 0.965]);
          g.with({ alpha: a1 }, () => { g.poly(p.map(([x, y]) => [x * 1.02, y * 1.03]), { fill: shade(c1, -0.45), alpha: 0.5 }).poly(p, { fill: g.linear([-H.r * q, 0], [H.r * q, 2 * H.r * q], [[0, shade(c1, 0.2)], [1, shade(c1, -0.26)]]), stroke: look.edge, width: 1 }).poly(lip, { stroke: shade(c1, 0.5), width: 1.1, alpha: 0.7 }); }); }
        const rows = phase(AT / px, 2.6, 6); if (rows > 0.01 && deep < 0.99) { const x0 = Math.floor(view[0] / AT), x1 = Math.ceil(view[2] / AT), y1 = Math.ceil(view[3] / AT), L = []; for (let j = 0; j <= y1; j++) L.push([[view[0], j * AT], [view[2], j * AT]]); for (let i = x0; i <= x1; i++) L.push([[i * AT, i <= 0 ? -AT : 0], [i * AT, view[3]]]); g.rect(view[0], -AT, -view[0], AT, { fill: tones1[1], alpha: rows }); g.line(L, { stroke: shade(look.film, -0.6), width: 1, alpha: 0.5 * rows }); }
      }
      // black silver grows out of the speck until it has the whole crystal
      const done = state.filter((x) => x.d > 0.985).map((x) => x.q.blob), from = (q, p, u) => [lerp(q.speck[0], p[0], u), lerp(q.speck[1], p[1], u)]; if (done.length) g.poly(done, { fill: black });
      for (const x of state) { if (x.d <= 0) continue; const u = 1 - (1 - x.d) ** 1.7; if (x.d <= 0.985) g.poly(x.q.blob.map((p) => from(x.q, p, u)), { fill: black }); if (big > 0.01) { const K = x.q.knot.map((p) => from(x.q, p, u)); g.line([...K, K[0]], { stroke: thread, thick: x.q.r * 0.062, alpha: 0.8 * big }).line([...K, K[0]], { stroke: shade(thread, 0.5), thick: x.q.r * 0.018, alpha: 0.7 * big }); } }
      if (s.dim > 0.01) g.circle(C, R + 0.6, { fill: look.ground, alpha: 0.8 * s.dim });
      // the specks, and the light that makes them
      const wide = Math.min(0.17 + 0.16 * s.dim, 5 * px), dots = [], halos = [];
      for (const x of state) { const { q } = x, u = s.fall < 1 && hash(q.i, 31) < 0.4 && q.c[0] > -30 ? part(s.fall, hash(q.i, 32) * 0.86, hash(q.i, 32) * 0.86 + 0.14) : 1, landed = (q.i ? hash(q.i, 31) < 0.4 && u >= 1 : 1) * s.mark, m = (q.i ? 1 : 1 - deep) * (x.struck ? 1 : 0) * Math.max(s.show * x.glow, landed) * (1 - part(x.d, 0, 0.35));
        if (x.struck && s.fall < 1 && s.mark > 0) ray(g, q.speck, u, 5, 0.26, look, near); if (m < 0.01) continue; if (m > 0.99 && big < 0.5) { dots.push(q.speck); halos.push(q.speck); } else { g.glow(q.speck, wide * 5, look.light, 0.7 * m); g.circle(q.speck, wide, { fill: mix(look.light, look.paper, 0.4), stroke: look.edge, width: 0.7, alpha: m }); } }
      const round = (p, r) => range(8, (i) => polar(r, (i / 8) * TAU, p)); const gold = mix(look.light, look.brass, 0.4); if (dots.length) { for (const [q, a1] of [[4.6, 0.13], [3.2, 0.2], [2, 0.42]]) g.poly(halos.map((p) => round(p, wide * q)), { fill: gold, alpha: a1, blend: "screen" }); g.poly(dots.map((p) => round(p, Math.max(wide * 1.1, 1.4 * px))), { fill: mix(look.light, look.paper, 0.35) }); }
      if (s.wet > 0.01) { const e = range(81, (i) => { const y = C[1] - R + (i * R) / 40; return [edgeOf(s, y), y]; }).filter((p) => Math.hypot(p[0] - C[0], p[1] - C[1]) < R); if (e.length > 1) g.line(e, { stroke: look.sea, thick: 1.1, alpha: 0.45 * s.wet }).line(e, { stroke: mix(look.sea, look.paper, 0.75), width: 2, alpha: s.wet }); }
      if (deep > 0.01) atoms(g, s, look, view, deep);
    });
  },
  notes: {
    answer: "It is in the film already, as specks of silver too small to see. Where light fell, crystals of silver salt gained a speck of about four silver atoms. A timed bath of developer turns those crystals into black silver, atom by atom, until the picture shows. The specks are called the latent image.",
    meet: [
      ["A roll in a drawer", "The specks can last for years. Films left in old cameras have been developed decades later and still held faint pictures."],
      ["An Antarctic hut", "In 2013, conservators found 22 negatives in a hut on Ross Island. They had been left there by Shackleton's Ross Sea party almost a hundred years before."],
      ["Airport scanners", "X-rays knock electrons loose too. A strong scanner leaves specks everywhere, and the film comes out gray with fog."],
      ["The dentist", "Dental X-rays were made on film for about a century. The picture stayed hidden until the film had been through the same two baths."],
    ],
    number: ["4 atoms", "About how much silver one crystal needs before a developer will turn all of it black."],
    wrong: ["The developer makes the picture.", "The light has already made it. The developer only turns each marked crystal black, so a film that caught no light comes out nearly clear."],
    about: { name: "Latent image", wiki: "https://en.wikipedia.org/wiki/Latent_image" }, see: ["chemistry/crystal-lattice", "chemistry/ionic-bond", "optics/pinhole-camera", "chemistry/catalyst"],
  },
};

/** One atom or ion as a small lit ball. */
const ball = (g, c, r, color, look, o = {}) => g.circle(c, r, { fill: g.radial(c, r, [[0, shade(color, 0.42)], [0.45, color], [1, shade(color, -0.5)]], [c[0] - r * 0.34, c[1] - r * 0.4]), stroke: look.edge, width: 1.1, ...o });
/** The edge of the crystal, atom by atom, and one round of light, electron and silver for every whole step of s.atoms. */
function atoms(g, s, look, wide, a) { g.with({ scale: AT, alpha: a }, () => lattice(g, s, look, wide.map((v) => v / AT))); }
/** One unit is the distance between neighbors, so the shading has numbers it can work with. */
function lattice(g, s, look, view) {
  const d = 1, fine = phase(d / g.px, 20, 34), at = (i, j) => [(i - 0.5) * d, (j + 0.5) * d], Br = mix(look.film, look.dusk, 0.16), Ag = mix(look.silver, look.sea, 0.22), rB = 0.6 * d, rA = 0.38 * d;
  const i0 = Math.floor(view[0] / d) - 1, i1 = Math.ceil(view[2] / d) + 2, j1 = Math.ceil(view[3] / d) + 1, sites = [[], []];
  for (let j = -1; j <= j1; j++) for (let i = i0; i <= i1; i++) if (j >= 0 || i <= 0) sites[(i + j + 200) % 2].push(at(i, j));
  const oct = (r) => (p) => range(8, (n) => polar(r, ((n + 0.5) / 8) * TAU, p));
  g.with({}, () => {
    const gel = mix(look.ground, look.dusk, 0.13); g.rect(view[0], view[1], view[2] - view[0], view[3] - view[1], { fill: gel }); if (view[3] > 0.5) g.poly([[view[0], -0.5], [-0.5, -0.5], [-0.5, 0.5], [view[2], 0.5], [view[2], view[3] + 1], [view[0], view[3] + 1]], { fill: shade(look.film, -0.72) });
    // gelatin: long loose threads around the crystal
    for (let n = 0; n < 7; n++) g.line(through(range(9, (q) => [view[0] + ((view[2] - view[0]) * q) / 8, -d * (3 + n * 2.1 + 1.5 * hash(q + n * 9, 41))]), 10), { stroke: look.dusk, thick: d * 0.5, alpha: 0.075 });
    if (fine < 0.99) g.poly(sites[1].map(oct(rA)), { fill: Ag }).poly(sites[0].map(oct(rB)), { fill: Br });
    if (fine > 0.01) g.with({ alpha: fine }, () => { for (const p of sites[1]) ball(g, p, rA, Ag, look); for (const p of sites[0]) ball(g, p, rB, Br, look); });
    const seat = [at(1, -1), at(2, -1), [at(1, 0)[0] + d / 2, at(1, -1)[1] - d * 0.86], at(3, -1)], struck = [[3, 3], [-2, 2], [6, 2], [1, 5]], starts = [[5.5, 1.5], [-3.5, 3.5], [3.5, 4.5], [7.5, 2.5]], Q = clamp(s.atoms, 0, 4);
    const total = clamp(Q / 4); if (total > 0) g.glow([at(2, -1)[0], at(2, -1)[1]], d * (3 + 5 * total), look.light, 0.5 * total);
    for (let n = 0; n < 4; n++) {
      const u = clamp(Q - n); if (u <= 0) continue; const B = at(...struck[n]), trail = part(u, 0.2, 0.3) * (1 - part(u, 0.46, 0.66)), T0 = [B[0] - DIR[0] * 9, B[1] - DIR[1] * 9]; if (trail > 0) g.line([B, T0], { stroke: g.linear(B, T0, [[0, alpha(look.light, 0.85 * trail)], [1, alpha(look.light, 0)]]), thick: d * 0.13 }); // the way the light came
      const S0 = at(...starts[n]), home = seat[n], glow = Math.sin(Math.PI * part(u, 0.24, 0.6));
      ray(g, B, part(u, 0, 0.27), d * 2.6, d * 0.24, look); if (glow > 0) g.glow(B, d * 1.7, look.light, 0.9 * glow);
      // the electron, along the gaps between the rows
      const e = phase(u, 0.27, 0.6), way = through([B, at(struck[n][0] - 0.5, struck[n][1] - 1.5), at(struck[n][0] - 1.5, struck[n][1] / 2 - 0.5), [home[0], home[1] + d * 0.2]], 12), m = Math.min(way.length - 1, e * (way.length - 1)), f = Math.floor(m), E = [lerp(way[f][0], way[Math.min(f + 1, way.length - 1)][0], m - f), lerp(way[f][1], way[Math.min(f + 1, way.length - 1)][1], m - f)];
      const sit = phase(u, 0.93, 1), I = phase(u, 0.5, 0.95), path = through([S0, [lerp(S0[0], home[0], 0.4), lerp(S0[1], home[1], 0.35) + d * 0.4], [home[0] + d * 0.9, home[1] + d * 0.5], home], 12), mi = I * (path.length - 1), fi = Math.min(path.length - 2, Math.floor(mi)), P = [lerp(path[fi][0], path[fi + 1][0], mi - fi), lerp(path[fi][1], path[fi + 1][1], mi - fi)];
      if (u > 0.27 && u < 0.96) { g.line(way.slice(0, f + 1).concat([E]), { stroke: look.light, width: 1.6, alpha: 0.6 * (1 - part(u, 0.8, 0.96)), dash: [2, 5], cap: "round" }); }
      if (u > 0.36) { const c = mix(Ag, look.light, 0.72 * sit), come = part(u, 0.36, 0.46); if (I > 0.02 && sit < 1) g.line(path.slice(0, fi + 1).concat([P]), { stroke: look.silver, width: 1.6, alpha: 0.7 * (1 - sit), dash: [2, 5] }); if (sit > 0) g.glow(P, d * 1.7, look.light, 0.6 * sit); ball(g, P, lerp(rA * come, d * 0.5, sit), c, look); }
      if (u > 0.27 && sit < 1) { g.glow(E, d * 1.1, look.light, 0.95 * (1 - sit)); g.circle(E, d * 0.17, { fill: look.paper, stroke: look.edge, width: 0.9, alpha: 1 - sit }); }
    }
  });
}
/** The strip the patch belongs to. DOT is where the far gull lies in the middle frame, in mm. */
const DOT = [-9.4, -3.2];
function wholeFilm(g, s, env, k) {
  const { look } = env, u = 1000 * k, a = phase(-s.z, 0.4, 2), S = shot(look, {}), tele = shot(look, { f: 85, pan: 9 }), wide = shot(look, { f: 35 }), tone = tones(look, { negative: 1 }), mid = [C[0] * k - DOT[0] * u, C[1] * k - DOT[1] * u], w = space(g, { yaw: 0, pitch: 90, scale: u, at: mid }), path = filmPath([[-95, 0], [95, 0]]);
  const own = (shotOf) => () => photo(g, look, shotOf, [-18, -12, 36, 24], { tone });
  strip(w, look, path, { edge: 1, alpha: a, frames: [{ s: 19, draw: own(wide), label: "11" }, { s: 57, draw: own(tele), label: "11A" }, { s: 95, draw: own(S), label: "12" }, { s: 133, draw: own(wide), label: "12A" }, { s: 171, draw: own(tele), label: "13" }] }); w.done(); clumps(g, s, env, k, mid, u);
  g.with({ at: mid, scale: u }, () => pencil(g, look, range(13, (i) => polar(1.25 + 0.08 * Math.sin(i * 1.7), -2 + (i / 11.4) * TAU, DOT)), { thick: 0.26, upto: part(s.ring, 0.72, 1) }));
}
/** Between one crystal and the whole picture the film shows its grain. The sizes repeat from scale to scale so that the zoom always has something to hold on to: a drawing device, not a measurement. */
function clumps(g, s, env, k, mid, u) {
  const { look } = env, px = g.px, a = phase(-s.z, 0.5, 1.7) * (1 - phase(-s.z, 3.4, 5.1)); if (a < 0.01) return;
  const x0 = Math.max(env.view[0], mid[0] - 18 * u), x1 = Math.min(env.view[2], mid[0] + 18 * u), y0 = Math.max(env.view[1], mid[1] - 12 * u), y1 = Math.min(env.view[3], mid[1] + 12 * u); if (x1 <= x0 || y1 <= y0) return;
  for (let n = 0; n < 12; n++) {
    const c = 1.9 ** n * k, big = c / px, sides = big > 26 ? 9 : 6, w = phase(big, 10, 20) * (1 - phase(big, 28, 60)); if (w < 0.01) continue; const dark = [], pale = [];
    for (let j = Math.floor(y0 / c); j * c < y1; j++) for (let i = Math.floor(x0 / c); i * c < x1; i++) { const id = i * 733 + j * 1217 + n * 91, q = hash(id, 51); if (q > 0.62) continue; const at = [(i + hash(id, 52)) * c, (j + hash(id, 53)) * c], r = c * (0.26 + 0.34 * hash(id, 54)), t = hash(id, 55) * 1.5; (q < 0.4 ? dark : pale).push(range(sides, (m) => polar(r * (0.75 + 0.4 * hash(id + m, 56)), t + (m / sides) * TAU, at))); }
    if (dark.length) g.poly(dark, { fill: look.edge, alpha: 0.22 * a * w }); if (pale.length) g.poly(pale, { fill: mix(look.film, look.paper, 0.4), alpha: 0.13 * a * w });
  }
}
