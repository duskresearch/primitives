// A candle standing on a round mirror. Light spreads from the flame in rings, the mirror folds each ring back up, and the folded
// rings have their center exactly as deep below the glass as the flame is high above it. Everything is traced from that.
import { P, add, along, clamp, dist, hash, length, lerp, phase, polar, rad, range, smooth, sub, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { candle, candleAt, dust, eye, eyeAt, light, ray, trace, wall } from "./parts.mjs";

const CX = -130, DISC = { c: [16, 92], r: 384, pitch: 25.5 }, SQ = Math.sin(rad(DISC.pitch)), K = 0.6;
const TOP = range(96, (i) => { const a = (i / 96) * Math.PI * 2; return [DISC.c[0] + (DISC.r - 13) * Math.cos(a), DISC.c[1] + (DISC.r - 13) * SQ * Math.sin(a)]; });
const FACE = wall([-900, 0], [900, 0]), FULL = 104;
const flameOf = (h) => [CX, -(h + 46)], under = (p) => [p[0], -p[1]];
/** The eye looks along the light that reaches it, so it looks at the image. */
const eyeFor = (ex, h, tall) => { const F = under(flameOf(h)), at = tall ? [118 + (ex - 80) * 0.42, -285] : [ex, -182], // a taller scene for a phone
  dir = Math.atan2(F[1] - at[1], F[0] - at[0]); return eyeAt({ at, dir, k: K, sees: dist(at, F) - 132.2 * K, pupil: 5, nerve: -1 }); };
/** The angle at which the light that reaches the eye meets the mirror, in degrees from a line straight up. */
const slantOf = (s, env) => { const E = eyeFor(s.ex, s.h, env?.tall).at; return Math.round((Math.atan((E[0] - CX) / (s.h + 46 - E[1])) * 180) / Math.PI); };
/** A large line in rows that hold together, so a phone gives it the full width. */
const rows = (...r) => r.map((s) => s.replaceAll(" ", "\u00a0")).join("\n");

export default {
  ask: "Where is the candle you see in a mirror?",
  live: true, still: 0.6,
  opening: { h: FULL, ex: 236, one: 0, r1: 60, rings: 0, fold: 0, below: 0, far: 470, ray: 0, wedge: 0, fan: 0, trace: 0, eye: 0, wall: 0, dim: 0 },
  frame: [-330, -250, 640, 500], tall: [-262, -262, 300, 500],
  title: { set: {}, frame: [-318, -232, 540, 440], tall: [-254, -254, 248, 430] },
  beats: [
    { say: "A candle stands on a mirror. A second one hangs beneath it, upside down, in a place where there is no candle.", at: "l", set: {}, frame: [-285, -236, 420, 450], tall: [-262, -262, 270, 480] },
    { say: "Light leaves the flame in waves. They spread the way rings do on a pond.", at: "r", set: { one: 1, r1: 92, rings: 0.8, far: 172, dim: 0.5 }, frame: [-250, -262, 236, 232], tall: [-248, -286, 236, 330] },
    { say: "When a ring meets the mirror, it turns back at the speed it came. The part that would have gone below is folded up above.", at: "bl", set: { one: 1, r1: 262, fold: 1, dim: 0.8 }, frame: [-390, -204, 520, 330], tall: [-392, -412, 524, 700] },
    { say: "The folded rings are round too. Their center is as far below the mirror as the flame is above it.", at: "l", set: { one: 0, r1: 330, rings: 0.85, fold: 1, below: 1, far: 262, dim: 0.75 }, frame: [-345, -270, 470, 490], tall: [-318, -330, 390, 600] },
    { say: "Follow one point on a ring down and back up. It leaves at the same angle it arrived. That is the law of reflection.", at: "bl", set: { ray: 1, wedge: 1, r1: 240 }, frame: [-196, -196, 420, 230], tall: [-196, -320, 400, 560] },
    { say: "Scratch the mirror and every ray still keeps that rule. But up close it is all slopes now, so each ray leaves a different way and the picture is lost.", at: "bl", set: { wall: 1 }, frame: [-56, -62, 200, 88], tall: [-6, -112, 104, 138] },
    { say: "A smooth mirror keeps the rays in order. Trace them all back and they seem to start from one spot, deep in the mirror. An eye can only tell which way light came in.", at: "l", set: { fan: 1, trace: 1, dim: 0.35 }, frame: [-316, -240, 610, 450], tall: [-205, -372, 400, 590] },
    { say: rows("Your eye sees a flame", "where no light has", "ever been."), size: "l", at: "l", set: { eye: 1, trace: 1, dim: 0.35 }, frame: [-240, -268, 560, 470], tall: [-204, -404, 476, 630] },
  ],
  play: { say: "Move the eye. Burn the candle down. Try to make the two angles differ.", at: "l", set: { eye: 1, trace: 1, wall: 0, dim: 0.35, wedge: 1 }, frame: [-240, -268, 560, 470], tall: [-204, -404, 476, 630] },
  handles: [
    { key: "ex", min: 80, max: 250, label: "Where the eye is, from left to right", from: 9, value: (s, env) => `Light meets the mirror at ${slantOf(s, env)} degrees and leaves at ${slantOf(s, env)}`, at: (s, env) => add(eyeFor(s.ex, s.h, env.tall).at, [0, -58]) },
    { key: "h", min: 34, max: FULL, label: "Height of the candle", from: 9, value: (s, env) => `The flame is ${Math.round((s.h + 46) / 10)} cm up, the one in the mirror ${Math.round((s.h + 46) / 10)} cm down, and both angles are ${slantOf(s, env)} degrees`, at: (s) => [CX - 24, -(s.h + 8)] },
  ],
  draw(g, s, env) {
    const { look, view, t, px, tall } = env, F = flameOf(s.h), I = under(F), C = candleAt({ at: [CX, 0], h: s.h }), lift = 1 - s.dim * 0.62;
    if (s.wall < 0.5) {
      // ---- the mirror: a silvered disc in a brass rim, and the candle in it
      const w = space(g, { yaw: 0, pitch: DISC.pitch, at: DISC.c });
      g.shadow([DISC.c[0] + 8, DISC.c[1] + 34], 440, 196, 0.75);
      w.cylinder({ at: [0, 0, -20], r: DISC.r, h: 20, n: 128, color: look.brass, lines: 2, rim: 0.012 }).done();
      g.poly(TOP, { fill: g.linear([0, -70], [0, 255], [[0, mix(look.ground, look.silver, 0.42)], [0.3, mix(look.ground, look.silver, 0.2)], [1, mix(look.ground, look.silver, 0.1)]]), stroke: look.edge, width: 1.2 });
      g.with({ clip: TOP }, () => {
        for (const [x, wd, a] of [[-330, 34, 0.06], [-276, 12, 0.05], [196, 60, 0.05]]) g.poly([[x, 300], [x + wd, 300], [x + wd + 190, -80], [x + 190, -80]], { fill: look.ink, alpha: a });
        g.with({ scale: [1, -1], alpha: 0.86 * lerp(1, 0.75, s.dim) }, () => { candle(g, look, C, { t, glow: 0.8 * lift }); });
        g.rect(-400, 0, 900, 260, { fill: g.linear([0, 0], [0, 250], [[0, alpha(look.ground, 0)], [1, alpha(look.ground, 0.42)]]) });
        if (s.eye > 0) g.with({ scale: [1, -1], alpha: 0.16 * s.eye }, () => { const E = eyeFor(s.ex, s.h, tall); eye(g, look, E, { part: "back" }); eye(g, look, E, { part: "front" }); });
      });
      candle(g, look, C, { t, glow: lift });

      // ---- waves
      const up = [[-1500, -1500], [1500, -1500], [1500, 0], [-1500, 0]], down = [[-1500, 0], [1500, 0], [1500, 1500], [-1500, 1500]];
      if (s.rings > 0) {
        const far = s.far, gap = 30, run = (c, clip, k) => k > 0.01 && g.with({ clip, blend: "screen" }, () => { for (let r = (t * 26) % gap; r < far; r += gap) if (r > 26) g.circle(c, r, { stroke: look.light, thick: 3.4, alpha: k * 0.62 * smooth((r - 26) / 40) * clamp((far - r) / (far * 0.55)) }); });
        run(F, up, s.rings); run(I, up, s.rings * s.fold); g.with({ clip: TOP }, () => { run(I, down, s.rings * s.below * 0.7); });
      }
      if (s.one > 0) g.with({ alpha: s.one }, () => {
        const half = Math.acos(clamp(-F[1] / s.r1, -1, 1)), a0 = Math.PI / 2 + half, a1 = Math.PI * 2.5 - half, arcOf = (c, a, b) => range(73, (i) => polar(s.r1, lerp(a, b, i / 72), c));
        g.beam(s.r1 > -F[1] ? arcOf(F, a0, a1) : arcOf(F, 0, Math.PI * 2), look.light, { thick: 4 });
        if (half > 0.01) g.line(arcOf(F, Math.PI / 2 - half, Math.PI / 2 + half), { stroke: look.enamel, width: 2, dash: [3, 7], cap: "round" }).beam(arcOf(I, -Math.PI / 2 - half, -Math.PI / 2 + half), look.enamel, { thick: 5, core: mix(look.enamel, look.light, 0.4) });
        // three points of the ring on their way: straight down, then straight back
        if (s.fold > 0 && half > 0.1) for (const k of [-0.62, -0.3, 0.3, 0.62]) { const q = polar(s.r1, Math.PI / 2 + k * half, F); if (q[1] > 6) g.arrow([q[0], q[1] - 5 * px], [q[0], -q[1] + 7 * px], { stroke: look.ink, width: 1.2, alpha: 0.75 * s.fold, head: 8, dash: [1, 0] }); }
      });
      if (s.below > 0) g.with({ alpha: s.below }, () => { // equal heights, measured
        g.line([[CX, F[1]], [CX, I[1]]], { stroke: look.enamel, width: 1.6, alpha: 0 });
        for (const q of [F, I]) g.line([[CX - 64, 0], [CX - 64, q[1]]], { stroke: look.enamel, width: 2.4, cap: "butt" }).line([[CX - 74, q[1]], [CX - 14, q[1]]], { stroke: look.enamel, width: 1.6, cap: "butt" });
        g.line([[CX - 74, 0], [CX - 54, 0]], { stroke: look.enamel, width: 2.4, cap: "butt" });
      });

      // ---- rays
      const bx = (p) => lerp(I[0], p[0], -I[1] / (p[1] - I[1])), E = s.eye > 0 || s.ray > 0 || s.wedge > 0 ? eyeFor(s.ex, s.h, tall) : null;
      if (s.fan > 0) {
        const xs = range(9, (i) => CX + 50 * 1.27 ** i * (tall ? 0.8 : 1)), P = xs.map((x) => trace(F, sub([x, 0], F), [FACE], { far: 700 }));
        for (const p of P) { ray(g, look, p.slice(0, 2), { strength: s.fan, width: 1.7, glow: 0.4, heads: false }); ray(g, look, p.slice(1), { strength: s.fan, width: 1.7, glow: 0.4 }); }
        if (s.trace > 0) g.line(P.map((p) => [p[1], I]), { stroke: look.light, width: 1.3, dash: [4, 6], alpha: 0.7 * s.trace * s.fan });
      }
      if (E) {
        const aim = (y) => under(E.mm(10.17, y * E.pupilWide * 0.5)), thread = trace(F, sub(aim(0), F), [FACE], { far: 700 }), mid = [bx(E.at), 0];
        if (s.ray > 0) {
          ray(g, look, thread, { strength: s.ray, width: 3 });
          // the piece of each ring that rides along it
          const turnAt = dist(F, mid), dir = [Math.atan2(mid[1] - F[1], mid[0] - F[0]), Math.atan2(mid[1] - I[1], mid[0] - I[0])];
          g.with({ clip: up }, () => { for (let q = (t * 26) % 30; q < 560; q += 30) if (q > 26) { const c = q < turnAt ? F : I, a = dir[q < turnAt ? 0 : 1], w = 15 / q; g.arc(c, q, a - w, a + w, { stroke: look.light, thick: 3, alpha: 0.7 * s.ray * clamp((560 - q) / 200) }); } });
        }
        if (s.eye > 0) {
          const cone = range(13, (i) => { const q = aim(lerp(-1, 1, i / 12)); return trace(F, sub(q, F), [FACE, E.faces]); });
          g.with({ alpha: s.eye }, () => eye(g, look, E, { part: "back" }));
          light(g, look, cone, { strength: s.eye, lines: 0.3 }); dust(g, look, cone, { t, n: 60, until: 330 });
          if (s.trace > 0) g.with({ alpha: s.eye * s.trace }, () => { g.poly([cone[0][1], cone[12][1], I], { fill: look.light, alpha: 0.16 }); g.line([[cone[0][1], I], [cone[12][1], I]], { stroke: look.light, width: 1.4, dash: [4, 6], alpha: 0.85 }); });
          g.with({ alpha: s.eye }, () => eye(g, look, E, { part: "front" }));
        }
        if (s.wedge > 0) {
          const a = Math.atan2(F[1], F[0] - mid[0]), b = Math.atan2(E.at[1], E.at[0] - mid[0]), n = -Math.PI / 2, R = 74;
          for (const [p, q] of [[a, n], [n, b]]) g.wedge(mid, R, p, q, { fill: look.enamel, alpha: 0.36 * s.wedge }).arc(mid, R, p, q, { stroke: look.enamel, width: 2.4, alpha: s.wedge });
          g.line([mid, [mid[0], -R - 34]], { stroke: look.ink, width: 1.3, dash: [3, 5], alpha: 0.9 * s.wedge });
          const deg = Math.round(((n - a) * 180) / Math.PI); for (const k of [-1, 1]) g.label(`${Math.abs(deg)}°`, polar(R + 20, n + k * Math.abs(n - a) * 0.5, mid), { size: 16, bold: true, alpha: s.wedge });
        }
      }
    }
    // closer still: the candle goes dark, and the mirror comes up cut through
    if (s.wall > 0) { g.flood(look.ground, { alpha: smooth((s.wall - 0.02) / 0.32) }); scratched(g, look, view, tall, s.wall, t); }
  },
  notes: {
    answer: "Nowhere. Light spreads from the candle, meets the mirror and turns back at the speed it came, so every ray leaves at the angle it arrived. The returning light then spreads as if it had started from a point behind the glass, as far back as the candle is in front. Your eye sees a candle there.",
    meet: [
      ["Bathroom mirrors", "Your reflection stands as far behind the glass as you stand in front. Step back one meter and the two of you are two meters farther apart."],
      ["Full-length mirrors", "A mirror half your height shows all of you, as long as it hangs at the right level. Stepping back does not change that."],
      ["Still lakes", "A calm lake shows the mountains upside down. Wind roughens the surface, and the picture breaks into streaks."],
      ["Cinema screens", "A screen is matte white on purpose. Its coating sends light out in every direction, so every seat sees the film."],
    ],
    number: ["½", "How much of your own height a wall mirror needs to show you from head to toe, however far away you stand."],
    wrong: ["A mirror swaps left and right.", "It swaps front and back. Raise the hand nearest the window and the hand nearest the window goes up in the mirror too. Only the way you face is reversed."],
    about: { name: "Specular reflection", wiki: "https://en.wikipedia.org/wiki/Specular_reflection" }, see: ["optics/concave-mirror", "optics/periscope", "mathematics/tessellation"],
  },
};

// Up close, the mirror cut through: polished silver on the left, the same silver scratched on the right. Every ray is traced off the slope it meets.
const EDGE = 46, SILVER = 11, DOWN = [Math.cos(rad(70)), Math.sin(rad(70))], AGO = 150;
const GROOVES = range(190, (i) => [EDGE + 2 + i * 4.6 + 2.8 * hash(i, 71), i % 2 ? 0.6 + 3 * hash(i, 72) ** 1.5 : -1.6 * hash(i, 73)]), SKIN = [[-900, 0], [EDGE, 0], ...GROOVES], FACETS = range(SKIN.length - 1, (i) => wall(SKIN[i], SKIN[i + 1]));
const depthAt = (x) => { const i = Math.max(1, SKIN.findIndex((p) => p[0] >= x)); return lerp(SKIN[i - 1][1], SKIN[i][1], (x - SKIN[i - 1][0]) / (SKIN[i][0] - SKIN[i - 1][0])); };
/** One ray, from a straight front of light AGO units before the middle of the mirror, so all of them keep time. */
const drops = (x) => { const y = depthAt(x), q = AGO + (x - EDGE) * DOWN[0] + y * DOWN[1]; return trace([x - q * DOWN[0], y - q * DOWN[1]], DOWN, FACETS, { far: 220, max: 6 }); };
const RAYS = [...range(8, (i) => drops(-50 + i * 12)), ...[54, 62, 71, 82, 90, 100, 111, 120, 129, 144, 153].map(drops)], FEW = [...range(5, (i) => drops(-48 + i * 22)), ...[54, 72, 81, 90].map(drops)];
/** k: 0 the mirror is still below the page, 1 it has risen and the light has come and gone. */
function scratched(g, look, [x0, y0, x1, y1], tall, k, t) {
  const deep = tall ? 78 : 46;
  const rise = (y1 + 20) * (1 - smooth((k - 0.14) / 0.34)), base = y1 + 5;
  g.with({ at: [0, rise] }, () => {
    const brass = [[-900, SILVER], [900, SILVER], [900, base], [-900, base]];
    g.poly(brass, { fill: g.linear([0, SILVER], [0, deep], [[0, look.brass], [0.4, mix(look.brass, look.ground, 0.4)], [1, look.ground]]) }).hatch([[Math.max(x0 - 9, -900), SILVER], [x1 + 9, SILVER], [x1 + 9, deep], [Math.max(x0 - 9, -900), deep]], { stroke: look.edge, gap: 5, alpha: 0.4 });
    g.poly([...SKIN, [910, SILVER], [-900, SILVER]], { fill: g.linear([0, -2], [0, SILVER], [[0, shade(look.silver, 0.5)], [0.3, look.silver], [0.62, shade(look.silver, -0.34)], [1, shade(look.silver, -0.08)]]) });
    // each side of a groove catches the light from the upper left, or doesn't
    for (let i = 2; i < SKIN.length - 1 && SKIN[i][0] < x1; i++) { const [a, b] = [SKIN[i], SKIN[i + 1]], lit = b[1] < a[1], d = 1.8; g.poly([a, b, [b[0], b[1] + d], [a[0], a[1] + d]], { fill: lit ? shade(look.silver, 0.6) : shade(look.silver, -0.5), alpha: lit ? 0.6 : 0.42 }); }
    g.line([[-900, SILVER], [900, SILVER]], { stroke: look.edge, width: 1.4 }).line(SKIN, { stroke: look.edge, width: 2.6 }).line(SKIN.map(([x, y]) => [x, y - 0.35]), { stroke: look.ink, width: 1.5 });
  });
  const late = (x) => 0.07 * clamp((x - x0) / (x1 - x0)); // the light comes in from the left
  (tall ? FEW : RAYS).forEach((p) => {
    const x = p[1][0]; if (x > x1 + 40) return;
    const a = phase(k, 0.26 + late(x), 0.48 + late(x)), b = phase(k, 0.48 + late(x), 0.86 + late(x)), out = p.slice(1), came = dist(p[0], p[1]), top = clamp((y0 - 6 - p[0][1]) / (p[1][1] - p[0][1]), 0, 0.9); // the part above the page takes no time
    if (a > 0) ray(g, look, [p[0], P(p[0], p[1], lerp(top, 1, a))], { width: 1.5, glow: 0.3, strength: 0.55, heads: false });
    if (b > 0) ray(g, look, upto(out, b), { width: 2.4, heads: false });
    // one crest of the light, a bead on every ray: a straight row going in, and on polished silver a straight row coming out
    const whole = came + length(out) * b, q = 70 + ((t * 26 + 77) % 190); if (b > 0 && q < whole) { const c = q < came ? along(p.slice(0, 2), q / came).p : along(out, (q - came) / length(out)).p; if (c[1] < y1) g.glow(c, 6, look.light, 0.7 * b).circle(c, 1.25, { fill: mix(look.light, look.ink, 0.6), alpha: b * clamp((q - 70) / 16) * clamp((whole - q) / 16) }); }
  });
}
