// The Design page: one dot of ink. It is printed, walks off and draws a bird, crosses a screen, lands on a poster,
// becomes the point where a railway ends, comes back up the track, and is drawn twelve times until it bounces.
import { P, TAU, add, along, clamp, cubic, length, lerp, part, rad, range, smooth, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { BIRD, FRAMES, HOME, POSTER, cherries, colorBar, cropMarks, curve, dot, frameArt, gantry, handles, hazed, hills, hop, loupe, pixels, placed, poster, sheet, target, track, view, zoetrope } from "./parts.mjs";

// ---- Where things are
const PIC = [0, -14], H0 = add(PIC, HOME), GLASS = 140, MAG = 12.6;
const BK = 1.15, B = [-300, 660], b = (x, y) => [B[0] + x * BK, B[1] + y * BK], N = (x, y, out, inn) => ({ p: [x, y], out, in: inn ?? [-out[0], -out[1]] });
const PANE = { at: [-152, 1496], cols: 12, rows: 12, s: 32 }, PC = [40, 1688], PR = 100;
const PO = [-405, 2290], PD = add(PO, POSTER.dot), COLS = POSTER.cols.flat().map((x) => PO[0] + x);
const VP = [-85, PO[1] + POSTER.h + 600], cam = view({ at: VP, f: 420, eye: [0, 0, 1] }), TOP = 2.2, SUN = 46, SMALL = 50, GATES = 6, BALL = 0.17;
const RAIL = 0.36, FOLD = VP[1] + 420, FW = 2 * RAIL * 420, FH = 204, SHOWN = [7, 8, 9, 10, 11, 0, 1, 2], frameY = (k) => FOLD + 26 + k * FH;
const DRUM = [VP[0], FOLD + 2260];

// ---- The walk: from its place in the picture, around the bird without lifting, through the screen, to the poster
const birdLine = placed([...BIRD.body, N(352, 142, [2, 38], [-6, -44]), N(258, 212, [-50, 34]), N(84, 332, [66, 8], [44, -36]), N(292, 322, [12, 22], [-46, -26]), N(302, 404, [14, 0], [0, -20]), N(346, 412, [-24, 4], [-14, 0])], B, BK);
const start = { p: H0, out: [-10, 150], in: [0, 0] }, first = { ...birdLine[0], in: [-190, 10] };
const NODES = [start, first, ...birdLine.slice(1)], one = curve(NODES, { n: 40 });
const s0 = length(one), toPane = cubic(one.at(-1), add(one.at(-1), [-70, 12]), add(PC, [0, -300]), PC, 50), toPoster = cubic(PC, add(PC, [0, 260]), add(PD, [70, -420]), add(PD, [0, -POSTER.r + 4]), 60);
const WALK = [...one, ...toPane.slice(1), ...toPoster.slice(1)], s1 = s0 + length(toPane), s2 = s1 + length(toPoster);
const reach = (() => { const at = [0]; for (let i = 1; i < NODES.length; i++) at.push(length(curve(NODES.slice(0, i + 1), { n: 40 }))); return at; })();

/** Where the dot is at step d of the story, and how big: { p, r, s: length of line behind it, far: its distance down the track } */
function where(d) {
  const u = (a) => clamp(d - a), go = (s) => along(WALK, s / s2).p;
  if (d <= 1) return { p: H0, r: 3, s: 0 };
  if (d <= 2) return { p: H0, r: lerp(3, 12, u(1) ** 3), s: 0 };
  if (d <= 3) { const s = s0 * u(2); return { p: go(s), r: 13, s }; }
  if (d <= 4) { const s = lerp(s0, s1, u(3)); return { p: go(s), r: lerp(13, PR, smooth(part(u(3), 0.55, 1))), s }; }
  const hang = (r) => [PD[0], PD[1] - POSTER.r + r];
  if (d <= 5) { const v = u(4), s = lerp(s1, s2, v), r = v < 0.4 ? lerp(PR, 26, smooth(v / 0.4)) : lerp(26, SMALL, smooth(part(v, 0.62, 1))); return { p: P(go(s), hang(r), part(v, 0.8, 1)), r, s }; }
  if (d <= 6) { const r = lerp(SMALL, POSTER.r, smooth(u(5))); return { p: hang(r), r, s: s2 }; }
  if (d <= 7) { const v = smooth(u(6)); return { p: [lerp(PD[0], VP[0], smooth(v)), lerp(PD[1], VP[1], v)], r: lerp(POSTER.r, SUN, v), s: s2 }; }
  if (d <= 8) { const v = u(7), out = smooth(part(v, 0, 0.25)), far = 8 ** (1 - part(v, 0.25, 1)), q = 420 / far; return { p: P(VP, [VP[0], VP[1] + q * (1 - BALL)], out), r: lerp(SUN, BALL * q, out), s: s2, far }; }
  if (d <= 10) { const f = u(8) * 4 + clamp((d - 9) / 0.62) * 3, k = Math.floor(f), w = 1 - Math.min(1, u(8) / 0.28), A = spot(Math.min(k, 7)), Z = spot(Math.min(k + 1, 7)), t = f - k, on = { p: P(A.p, Z.p, t), r: A.r, squash: lerp(A.squash, Z.squash, t) };
    if (w > 0) return { p: P(on.p, [VP[0], VP[1] + 420 * (1 - BALL)], smooth(w)), r: lerp(on.r, BALL * 420, smooth(w)), squash: on.squash * (1 - w), s: s2 };
    const j = part(d, 9.62, 10); if (j <= 0) return { ...on, s: s2 };
    const from = spot(7), to = slot(24), up = -150; return { p: [from.p[0], lerp(from.p[1], to[1], j) + up * 4 * j * (1 - j) * (1 - j)], r: lerp(from.r, 17, j), squash: -0.12 * Math.sin(j * Math.PI), s: s2, drop: j }; }
  return { p: slot(24), r: 0, s: s2, drop: 1 };
}
/** The ball in picture k of the hanging strip. */
function spot(k) { const i = SHOWN[k], { h, squash } = hop(i / FRAMES), r = FW * 0.125, sy = 1 - squash, floor = FH * 0.86; return { p: [VP[0], frameY(k) + floor - r * sy - h * (floor - 2 * r - FH * 0.1)], r, squash }; }
/** The middle of the far wall of the drum. */
function slot(pitch) { const a = (pitch * Math.PI) / 180; return [DRUM[0], DRUM[1] - 260 * Math.sin(a) - 55 * Math.cos(a)]; }

/** Fill the slits in the far wall with the wall's own shades as the drum speeds up. zoetrope() stops drawing them all at once, so they have to be shut by then. */
function shutSlits(g, look, pitch, turned, k) {
  if (k <= 0) return;
  const S = Math.sin(rad(pitch)), C = Math.cos(rad(pitch)), E = look.enamel, pt = (a, z) => [DRUM[0] + 260 * Math.sin(a), DRUM[1] + 260 * Math.cos(a) * S - z * C];
  const fill = g.linear([DRUM[0] - 260, 0], [DRUM[0] + 260, 0], [[0, shade(E, -0.52)], [0.3, shade(E, -0.36)], [0.75, shade(E, -0.12)], [1, shade(E, -0.3)]]);
  for (const j of range(FRAMES)) { const a = ((j + turned) * TAU) / FRAMES; if (Math.cos(a) < -0.03) g.poly([pt(a - 0.056, 101), pt(a + 0.056, 101), pt(a + 0.056, 182), pt(a - 0.056, 182)], { fill, alpha: k }); }
}

export default {
  flow: true, live: true, still: 0.42,
  ask: "Everything on a printed page is ink that someone decided to put there. It starts with one dot.",
  opening: { d: 0, glass: 1, slip: 0, tidy: 0, lines: 0, pitch: 24, fast: 0 },
  frame: [-300, -260, 620, 480], tall: [-290, -260, 480, 520],
  title: { set: {}, frame: [-290, -250, 560, 452], tall: [-262, -262, 420, 520] },
  thumb: 0, cover: 0,
  stops: [
    { stop: "Printing", say: "Yellow goes down first, then magenta. Where they overlap you see red.", go: 0, flood: "paper", set: { d: 1, glass: 0, slip: 1 }, frame: [H0[0] - 17, H0[1] - 6.2, 28, 13], tall: [H0[0] - 6, H0[1] - 9, 12, 18], at: "bl" },
    { say: "Slide every dot into its exact place, step back, and four inks are a pair of cherries.", set: { d: 2, glass: 0 }, frame: [-228, -277, 530, 530], tall: [-196, -331, 392, 676], tallRoom: [0, 0.06, 1, 0.87], at: "r" },
    { stop: "Drawing", say: "The dot goes for a walk and leaves a line. Seventeen points, with handles that aim the curve between them, are enough for a bird.", go: 1, set: { d: 3, glass: 0 }, frame: [-354, 610, 660, 600], tall: [-322, 560, 640, 640], at: "l" },
    { say: "A screen has no lines, only squares. Each square takes as much red as the dot covers of it.", set: { d: 4, glass: 0 }, frame: [-168, PANE.at[1] - 43, 460, 462], tall: [-180, PANE.at[1] - 190, 440, 600], tallRoom: [0, 0.08, 1, 0.86], at: "r" },
    { stop: "Layout", say: "Drop things on a page anywhere, all about the same size, and nothing says where to look first.", go: 2, set: { d: 5, glass: 0 }, frame: [-430, PO[1] - 30, 690, 965], tall: [-425, PO[1] - 60, 680, 1000], at: "l" },
    { say: "Line them up on four columns and make one thing much bigger. Now you see the dot, then the bird, then the words.", set: { d: 6, glass: 0, tidy: 1, lines: 1 }, frame: [-369, PO[1], 640, 640], tall: [-425, PO[1] - 30, 680, 960], at: "r" },
    { stop: "Perspective", say: "The columns run on into the distance, looking closer and closer, until they shrink to a point.", go: 3, set: { d: 7, glass: 0, tidy: 1, lines: 1 }, frame: [-585, VP[1] - 815, 1000, 950], tall: [-400, VP[1] - 640, 630, 1010], at: "l" },
    { say: "The dot is the same size all the way down the track. Halve its distance and it looks twice as big.", set: { d: 8, glass: 0, tidy: 1, lines: 1 }, frame: [-656, VP[1] - 165, 830, 610], tall: [-330, VP[1] - 160, 490, 640], at: "bl" },
    { stop: "Motion", say: "Draw the dot again and again, moving it a little each time. No single drawing moves.", go: 4, set: { d: 9, glass: 0, tidy: 1, lines: 1 }, frame: [-330, frameY(3) - 40, 490, 690], tall: [-290, frameY(3) - 40, 410, 690], at: "r" },
    { say: "Stand twelve drawings inside a drum with twelve slits, and look in through the slits.", set: { d: 10, glass: 0, tidy: 1, lines: 1 }, frame: [-365, DRUM[1] - 335, 560, 555], tall: [-368, DRUM[1] - 470, 566, 700], tallRoom: [0, 0.07, 1, 0.87], at: "l" },
    { say: "Spin it once a second. Each passing slit shows you one still picture, your brain joins them up, and the dot bounces.", set: { d: 11, glass: 0, tidy: 1, lines: 1, pitch: 9, fast: 1 }, frame: [-235, DRUM[1] - 164, 300, 140], tall: [-172, DRUM[1] - 210, 174, 230], at: "bl", flood: "enamel" },
  ],
  draw(g, s, env) {
    const { look, view: v, t, px } = env, near = (y0, y1) => v[3] > y0 && v[1] < y1, D = where(s.d);
    // ---- the print
    if (near(-420, 420)) {
      const show = [v[0] - PIC[0], v[1] - PIC[1], v[2] - PIC[0], v[3] - PIC[1]], off = [, [2.3 * s.slip, -1.35 * s.slip], [-1.1 * s.slip, 1.6 * s.slip]];
      sheet(g, look, -262, -330, 524, 660, { lift: 0.4 }, () => {
        cropMarks(g, look, [-216, -270, 432, 500]); for (const c of [[0, -298], [0, 258], [-239, -20], [239, -20]]) for (const [k, ink] of ["yellow", "magenta", "cyan", "black"].entries()) target(g, look, add(c, off[k] ?? [0, 0]), 11, { color: look[ink] });
        colorBar(g, look, -88, 288, 22); cherries(g, look, { at: PIC, off, within: show });
      });
    }
    // ---- the line it leaves
    const line = upto(WALK, D.s / s2);
    if (line.length > 1 && near(-100, PD[1])) g.line(line, { stroke: look.red, thick: 8.5, cap: "round" });
    if (s.glass > 0.0004) { const m = Math.exp(Math.log(MAG) * s.glass), h = GLASS / m + 6; loupe(g, look, { at: H0, r: GLASS, angle: 44, long: 1.9 }, () => g.with({ at: H0, scale: m }, () => cherries(g, look, { at: [-HOME[0], -HOME[1]], off: [, [2.3 * s.slip, -1.35 * s.slip], [-1.1 * s.slip, 1.6 * s.slip]], within: [HOME[0] - h, HOME[1] - h, HOME[0] + h, HOME[1] + h] }))); }
    // ---- the bird
    if (near(560, 1240)) { NODES.forEach((n, i) => { if (i) handles(g, look, n, { s: 14, grow: smooth((D.s - reach[i]) / 90 + 0.2) * (D.s > reach[i] - 18 ? 1 : 0), alpha: clamp((D.s - reach[i]) / 20 + 0.6) }); }); if (D.s > reach[2]) g.circle(b(...BIRD.eye), 8 * BK, { fill: look.black, alpha: clamp((D.s - reach[2]) / 60) }); }
    // ---- the screen
    if (near(PANE.at[1] - 40, PANE.at[1] + 450)) { const seen = line.filter((p) => p[1] > PANE.at[1] - 20 && p[1] < PANE.at[1] + 404).filter((_, i) => i % 2 === 0);
      const close = (x, y) => { for (let i = 1; i < seen.length; i++) { const a = seen[i - 1], c = seen[i]; if (y < a[1] || y > c[1]) continue; return Math.abs(x - lerp(a[0], c[0], (y - a[1]) / (c[1] - a[1] || 1))) < 4.25; } return false; };
      pixels(g, look, PANE, (x, y) => Math.hypot(x - D.p[0], y - D.p[1]) < D.r || close(x, y));
      const box = [PANE.at, add(PANE.at, [384, 0]), add(PANE.at, [384, 384]), add(PANE.at, [0, 384])]; if (s.d > 3 && s.d < 5) g.with({ clip: box }, () => g.circle(D.p, D.r, { stroke: look.edge, width: 1.6, alpha: 0.85 })); }
    // ---- the poster
    if (near(PO[1] - 40, PO[1] + POSTER.h + 60)) { poster(g, look, { at: PO, tidy: smooth(s.tidy), lines: s.lines, dot: s.d > 6.02 }); if (line.length > 1) g.line(line.filter((p) => p[1] > PO[1] - 60), { stroke: look.red, thick: 8.5, cap: "round" }); }
    // ---- the railway
    const back = s.d > 7 && s.d <= 8.3;
    if (near(PO[1] + POSTER.h - 20, FOLD + 60)) {
      hills(g, look, { y: VP[1], high: 104, wide: 300, d: 1.9, seed: 3 }); hills(g, look, { y: VP[1], high: 74, wide: 240, d: 1.15, seed: 5 }); hills(g, look, { y: VP[1], high: 40, wide: 190, d: 0.6, seed: 8 });
      g.rect(v[0], VP[1], v[2] - v[0], 190, { fill: g.linear([0, VP[1]], [0, VP[1] + 190], [[0, alpha(look.shadow, 0.16)], [1, alpha(look.shadow, 0)]]) });
      g.poly([[VP[0] - 264.6, FOLD], [VP[0] + 264.6, FOLD], [VP[0] + 264.6, FOLD + 18], [VP[0] - 264.6, FOLD + 18]], { fill: mix(look.ground, look.shadow, 0.5), stroke: look.edge, width: 1 });
      track(g, look, cam, { from: 1, half: RAIL, gap: 0.3, haze: (y) => (y - 1) * 0.06 });
      const deep = D.far ?? (s.d > 8 ? 1 : 1e9), gate = (i) => gantry(g, look, cam, { y: 1 + i * 0.9, half: 0.95, high: TOP, haze: i * 0.13 });
      for (let i = GATES; i >= 0; i--) if (1 + i * 0.9 > deep) gate(i);
      const wires = clamp((s.lines - 0.2) / 0.8); if (wires > 0) g.line(COLS.map((x) => { const a = [x, PO[1] + POSTER.h]; return [a, P(a, VP, wires)]; }), { stroke: shade(look.cyan, -0.12), width: 1.7, cap: "butt" });
      for (const f of [8, 4, 2]) if (s.d > 7.25 && deep <= f * 0.96) { const q = 420 / f; dot(g, look, [VP[0], VP[1] + q * (1 - BALL)], BALL * q, { wet: 0, shadow: 0.8 }); }
      if (back) dot(g, look, D.p, D.r, { shadow: smooth((s.d - 7.2) * 5), squash: D.squash });
      for (let i = GATES; i >= 0; i--) if (1 + i * 0.9 <= deep) gate(i);
      if (wires > 0.98) for (let i = GATES; i >= 0; i--) for (const x of COLS) { const q = 420 / (1 + i * 0.9), X = VP[0] + ((x - VP[0]) / 600) * (TOP - 1) * q, y = VP[1] - (TOP - 1) * q; g.rect(X - 0.011 * q, y - 0.012 * q, 0.022 * q, 0.05 * q, { fill: hazed(look, look.brass, i * 0.13), stroke: look.edge, width: q > 150 ? 0.9 : 0.4 }); }
    }
    // ---- the strip of drawings hanging from the end of the track
    if (near(FOLD - 20, frameY(8) + 60)) {
      const x = VP[0] - FW / 2, y1 = frameY(8) + 14, h = y1 - FOLD;
      for (const [k, a] of [[1, 0.09], [0.6, 0.1], [0.25, 0.12]]) g.rect(x + 12 * k, FOLD + 16 * k, FW, h, { fill: look.shadow, alpha: a });
      g.rect(x, FOLD, FW, h, { fill: g.linear([0, FOLD], [0, FOLD + 260], [[0, shade(look.paper, -0.2)], [0.25, shade(look.paper, 0.1)], [1, look.paper]]), stroke: look.edge, width: 1.1 });
      for (let k = 0; k < 8; k++) if (near(frameY(k), frameY(k + 1))) { const o = [x, frameY(k)]; g.line([[x, o[1]], [x + FW, o[1]]], { stroke: look.black, width: 1.1, alpha: 0.7 }); frameArt(g, look, (a, c) => [o[0] + a, o[1] + c], SHOWN[k], { w: FW, h: FH }); }
      g.line([[x, frameY(8)], [x + FW, frameY(8)]], { stroke: look.black, width: 1.1, alpha: 0.7 });
      for (const sd of [-1, 1]) g.rect(VP[0] + sd * FW / 2 - 6.5, FOLD - 12, 13, h + 12, { fill: mix(look.enamel, look.paper, 0.45), stroke: look.edge, width: 0.9 });
    }
    // ---- the drum
    if (near(DRUM[1] - 420, DRUM[1] + 320)) {
      const slow = t * 0.28, whole = Math.floor(slow), f = s.fast, calm = f > 0.5, turned = (slow - whole) * (1 - smooth(part(f, 0.05, 0.5))), veil = smooth((f - 0.4) / 0.4);
      zoetrope(g, look, { at: DRUM, pitch: s.pitch, turn: turned, step: calm ? Math.floor(t * 12) : -whole, veil, inside: () => { if (veil <= 0.5) shutSlits(g, look, s.pitch, turned, part(veil, 0, 0.42)); if (D.drop && s.d < 10.05) dot(g, look, D.p, D.r, { squash: D.squash, alpha: 1 - part(D.drop, 0.9, 1) }); } });
    }
    // ---- the dot
    if (s.d >= 1.5 && !back && !(D.drop && D.drop > 0.5) && s.d < 10) { const inPane = Math.abs(D.p[0] - PC[0]) < 192 && D.p[1] > PANE.at[1] - D.r && D.p[1] < PANE.at[1] + 384 + D.r; if (!inPane) dot(g, look, D.p, D.r, { wet: smooth((s.d - 1.4) * 3) * (1 - smooth((s.d - 4.8) * 5) * (1 - smooth((s.d - 6) * 5))), squash: D.squash }); }
  },
};

