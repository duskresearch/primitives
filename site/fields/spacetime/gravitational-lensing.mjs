import { TAU, along, clamp, lerp, mod, range, solve, smooth } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { earth, lightPath, sheet, stars, well } from "./parts.mjs";
import { bentGalaxy, blueGalaxy, deepField, goldGalaxy } from "./_gravitational-lensing.mjs";

// The line of sight runs along x: Earth at -FAR, the gold galaxy at 0, the blue one at +FAR. The bending is drawn far stronger than it is, or nothing would show.
const FAR = 540, MASS = 30, BLUE = 50, GOLD = 62;
/** One path of light in a flat plane, from Earth outward at `up` radians above the line, and where it crosses the blue galaxy's distance. */
const lineOut = (up, rs, step = 6) => lightPath({ rs: Math.max(rs, 0.02), from: [-FAR, 0], dir: [Math.cos(up), Math.sin(up)], length: FAR * 2.3, step });
const reach = (pts) => { for (let i = 1; i < pts.length; i++) if (pts[i][0] >= FAR) return lerp(pts[i - 1][1], pts[i][1], (FAR - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return -1e3; };
const cut = (pts) => { const i = pts.findIndex((p) => p[0] >= FAR); return i < 0 ? pts : [...pts.slice(0, i), [FAR, reach(pts)]]; };
/** The slope at Earth of the light that comes round one side, for a blue galaxy `off` to that side. */
const slopeTo = (off, rs) => (rs < 1 ? Math.atan2(off, 2 * FAR) : solve((a) => reach(lineOut(a, rs, 10)) - off, 0.1, 0.6, 22));
const HALF = slopeTo(0, MASS), RING = FAR * Math.tan(HALF); // where the ring appears, drawn at the distance of the gold galaxy
const SHUT = 0.6; // sky 1: we stand on Earth and look along the line. From 1 down to SHUT the ring closes back into one galaxy, and from there to 0 the camera leaves Earth and swings out to the side
/** Light leaving the blue galaxy in every direction, in wedges. What meets the gold galaxy stops there, and the rest goes by, turned by the dent. */
const sunburst = (rs) => {
  const graze = Math.asin(GOLD / Math.sqrt(1 - rs / GOLD) / FAR), ray = (a) => { const d = [Math.cos(a), Math.sin(a)]; return d[0] > -0.2 ? [[FAR, 0], [FAR + d[0] * 700, d[1] * 700], [FAR + d[0] * 1500, d[1] * 1500]] : lightPath({ rs: Math.max(rs, 0.02), from: [FAR, 0], dir: d, length: 1700, step: 14 }); }, N = 111, M = 3; // with 111 wedges, Earth lies in a lit one from each side
  const by = range(N + 1, (i) => ray(Math.PI + graze + ((TAU - 2 * graze) * i) / N)), into = range(M + 1, (i) => { const pts = ray(Math.PI - graze * 0.98 + (1.96 * graze * i) / M), k = pts.findIndex((p) => Math.hypot(...p) < GOLD * 0.55 || p[0] < 0); return k > 0 ? pts.slice(0, k) : pts; });
  return [...range(N + 1, (i) => i).filter((i) => i < N && i % 2 === 0).map((i) => [by[i], by[i + 1]]), [into[1], into[2]]];
};

export default {
  ask: "How can one galaxy turn the light of another into a ring?",
  live: true, still: 1.4,
  opening: { yaw: 0, pitch: 46, sky: 1, bx: 0, by: 0, bend: 0, fan: 0, pair: 0, seem: 0, round: 0, cloth: 0, mark: 0, over: 0 },
  frame: [-190, -165, 380, 330], tall: [-160, -230, 320, 460],
  title: { set: { bx: 9, by: -6 }, frame: [-190, -190, 380, 380], tall: [-186, -190, 372, 380], room: [0.452, 0.075, 0.975, 0.905] },
  beats: [
    { say: "A blue galaxy shines from far behind a heavy gold one.", at: "bl", set: { bx: 262, by: -88 }, frame: [-120, -170, 470, 290], tall: [-125, -380, 360, 530] },
    { say: "Line them up, and the blue one ought to vanish behind the gold one. Instead its picture stretches into arcs.", at: "l", set: { bx: 34, by: -14 }, frame: [-175, -170, 350, 340], tall: [-165, -230, 330, 460] },
    { say: "Up close it is still the same galaxy. Its two arms and all of its stars are there, drawn out along a circle.", at: "l", set: { bx: 34, by: -14 }, frame: [84, -132, 118, 118], tall: [20, -210, 190, 300] },
    { say: "Leave Earth and look at all of this from above. The blue galaxy shines in every direction. In flat space, light runs straight, and the gold galaxy stands in our way.", at: "tl", set: { sky: 0, fan: 1, cloth: 1, over: 1 }, frame: [-620, -300, 1240, 600], tall: [-250, -640, 500, 1200] },
    { say: "But a galaxy is so heavy that it dents space. Light that passes close turns, and from each side one path now ends at Earth. The real turn is tiny, so it is drawn huge here.", at: "tl", set: { sky: 0, bend: 1, fan: 0.75, pair: 1, cloth: 1, over: 1 } },
    { say: "Our eyes know nothing about the turn. They look straight back along the light and see the blue galaxy in two wrong places.", at: "bl", set: { sky: 0, bend: 1, fan: 0.22, pair: 1, seem: 1, cloth: 0.75 }, frame: [-610, -330, 1240, 610], tall: [-352, -700, 800, 1290] },
    { say: "Space is dented all the way around, so light comes past on every side.", size: "l", at: "tl", set: { yaw: 32, pitch: 24, sky: 0, bend: 1, pair: 1, round: 1 }, frame: [-530, -285, 1090, 520], tall: [-190, -420, 380, 760], room: [0.02, 0.1, 1, 1] },
    { say: "Back on Earth, we look along that line. The dent turns light toward us from every side of the gold galaxy at once, so one small galaxy fills a whole circle.", at: "r", set: { yaw: 32, pitch: 24, bend: 1, pair: 1, round: 1 }, frame: [-174, -178, 348, 348], tall: [-165, -230, 330, 460] },
  ],
  play: { say: "The dashed circle is where the blue galaxy really is. Drag it until its light closes into one perfect ring.", at: "l", set: { bx: 66, by: -44, mark: 1 }, frame: [-225, -222, 450, 444], tall: [-205, -260, 410, 540] },
  handles: [{ key: "bx", keys: ["bx", "by"], ranges: [[-135, 135], [-105, 105]], label: ["Blue galaxy, left and right", "Blue galaxy, up and down"], from: 9, at: (s) => [s.bx, s.by], drag: (p) => ({ bx: p[0], by: p[1] }),
    value: (s) => { const b = Math.hypot(s.bx, s.by), far = Math.round((100 * b) / RING); return b < 5 ? "Straight behind the gold galaxy. Its light closes into one ring" : b < BLUE ? `${far} percent of the ring's radius off center. Two long arcs reach for each other` : `${far} percent of the ring's radius off center. A large arc on one side and a small one on the other`; } }],
  draw(g, s, env) {
    const { look: K, t, tall, view: [x0, y0, x1, y1] } = env, off = smooth((SHUT - s.sky) / SHUT), open = smooth((s.sky - SHUT) / (1 - SHUT)), in1 = 1 - off;
    const yaw = lerp(90, tall ? 90 - (90 - s.yaw) * 0.09 : s.yaw, off), pitch = Math.max(0.01, s.pitch * (tall ? 1.45 : 1) * off), w = space(g, { yaw, pitch }), flat = smooth((pitch - 4) / 14), cl = s.cloth * off;
    stars(g, K, { alpha: 0.8 * (1 - 0.75 * cl) }); deepField(g, K, s.sky);
    const rs = MASS * s.bend, W = well({ rs: Math.max(rs, 0.05), r: GOLD, out: 520 }), lie = (x, y) => cl * W.z(Math.hypot(x, y)), c = w.p([0, 0, lie(0, 0) + 34 * cl]);
    if (off > 0.001 || (s.round > 0.01 && open < 1)) {
      if (cl * flat > 0.01) sheet(w, K, { wells: [W], reach: 1000, alpha: 0.85 * cl * flat, minor: 1 });
      // Earth. We leave it from the ground: it rises from below the page, and sinks there when we come back
      const e0 = w.p([-FAR, 0, 0]), big = (x1 - x0) * (tall ? 0.6 : 0.34), small = tall ? 44 : 30, eR = small * (big / small) ** (in1 ** 1.3), e = [lerp(e0[0], (x0 + x1) / 2, in1 ** 1.5), lerp(e0[1], y1 + big * 1.12, in1 ** 2)], dx = e[0] - e0[0], dy = e[1] - e0[1];
      const put = (p, f) => { const y = p[1] * Math.cos(f), q = w.p([p[0], y, p[1] * Math.sin(f) + lie(p[0], y)]), k = Math.max(0, -p[0] / FAR) ** 3; return [q[0] + dx * k, q[1] + dy * k]; };
      if (s.fan * flat > 0.01) w.paint([0, 0, 0], () => { const o = w.p([FAR, 0, 0]), R = 1450; const far = mix(K.sea, K.web, 0.25), last = (FAR - 24) / R, ink = g.radial(o, R, [[0, alpha(mix(K.sea, K.ink, 0.7), 0.95)], [0.1, alpha(mix(K.sea, K.ink, 0.4), 0.6)], [0.3, alpha(mix(K.sea, K.ink, 0.12), 0.42)], [0.62, alpha(far, 0.3)], [1, alpha(far, 0)]]); const into = g.radial(o, R, [[0, alpha(mix(K.sea, K.ink, 0.7), 0.95)], [0.1, alpha(mix(K.sea, K.ink, 0.4), 0.6)], [last * 0.75, alpha(mix(K.sea, K.ink, 0.12), 0.42)], [last * 0.96, alpha(K.sea, 0)], [1, alpha(K.sea, 0)]]), wedges = sunburst(rs); for (const [i, [a, b]] of wedges.entries()) g.poly([...a, ...b.toReversed()].map((p) => put(p, 0)), { fill: i === wedges.length - 1 ? into : ink, alpha: s.fan * flat, blend: "screen" }); }, { layer: -3 });
      // the paths that reach us: two at first, then more swing out from them around the line like the ribs of an umbrella
      const hole = open > 0 ? 200 * open : 0, whole = cut(lineOut(slopeTo(0, rs), rs)), gone = smooth((in1 - 0.3) / 0.7), from = -FAR * (1 - gone), path = whole.filter((p) => p[1] >= hole && p[0] >= from), n = 24, soft = (q, color, a) => (gone < 0.01 || q.length < 3 ? alpha(color, a) : g.linear(q[0], q[Math.min(q.length - 1, Math.ceil(q.length * 0.45))], [[0, alpha(color, lerp(a, 0, smooth(gone * 4) * (1 - open)))], [1, alpha(color, a)]])), near = (f) => smooth((Math.cos(f) * w.eye[1] + Math.sin(f) * w.eye[2] + 0.35) / 0.7);
      const ribs = s.round < 0.01 ? [] : range(n, (i) => { const a = (((i + 0.5) / n) * TAU + Math.PI) % TAU - Math.PI, rest = Math.abs(a) < Math.PI / 2 ? 0 : Math.sign(a) * Math.PI; return rest + (a - rest) * s.round; });
      const line = (f, thick, a) => { const q = path.map((p) => put(p, f)); w.paint([0, 0, 0], () => { const ink = soft(q, K.light, 1); g.line(q, { stroke: ink, thick: thick * 5, alpha: a * 0.13, blend: "screen", cap: "butt" }).line(q, { stroke: ink, thick, alpha: a, cap: "butt" }); }, { layer: near(f) > 0.5 ? 3 : 0 }); };
      if (path.length > 2) {
        ribs.forEach((f, i) => { if (i % 2) return; const h = ribs[i + 1], m = near((f + h) / 2), q = [...path.map((p) => put(p, f)), ...path.toReversed().map((p) => put(p, h))]; w.paint([0, 0, 0], () => g.poly(q, { fill: g.linear(gone > 0 ? q[0] : e, w.p([FAR, 0, 0]), [[0, alpha(K.light, 0.34 * (1 - smooth(gone * 4)))], [0.5, alpha(mix(K.light, K.brass, 0.35), 0.26)], [1, alpha(mix(K.light, K.sea, 0.6), 0.34)]]), alpha: s.round * lerp(0.4, 1, m) }), { layer: m > 0.5 ? 3 : 0 }); });
        for (const f of ribs) line(f, 1.4, Math.min(1, s.round * 3) * lerp(0.4, 0.95, near(f)));
        if (s.pair > 0.01) for (const f of [0, Math.PI]) line(f, lerp(2.8, 1.4, s.round), s.pair * lerp(1, lerp(0.4, 0.95, near(f)), s.round));
        const beads = [...(s.pair > 0.01 ? [[0, s.pair], [Math.PI, s.pair]] : []), ...ribs.map((f) => [f, s.round])].flatMap(([f, a]) => range(4, (k) => { const p = along(whole, 1 - mod(t * 0.11 + k / 4, 1)).p; return p[1] < hole ? null : [put(p, f), a * smooth((p[0] - from) / 90 + 1 - smooth(gone * 6))]; }).filter(Boolean));
        w.paint([0, 0, 0], () => { for (const [q, a] of beads) g.glow(q, 13, K.light, 0.7 * a).circle(q, 2.7, { fill: "#fffaf0", alpha: a }); }, { layer: 4 });
      }
      // where the light seems to come from: the same galaxy, slid out to both sides
      if (s.seem > 0.01) for (const k of [1, -1]) { const a = Math.atan2(whole[1][1], whole[1][0] + FAR), q = w.p([FAR, 2 * FAR * Math.tan(a) * k * s.seem, 0]), v = Math.min(1, s.seem * 5) * off; w.paint([0, 0, 0], () => { g.line([e, q], { stroke: K.ink, width: 1.5, dash: [4, 7], alpha: 0.85 * v }); blueGalaxy(g, K, { c: q, r: BLUE * 1.1, alpha: 0.6 * v }); }, { layer: 0.5 }); }
      const E = space(g, { yaw, pitch: Math.max(6, pitch), at: e }); w.done();
      picture(); if (off > 0.001) earth(E, K, { at: [0, 0, 0], r: eR, spin: (tall ? 150 : 20) + t * 3, sun: [900, -900, 900], clouds: true, night: 0.8 }); E.done();
    } else picture();
    /** The blue galaxy, bent when we look along the line, and the gold one in front of it. */
    function picture() {
      const lean = tall ? -0.7 * (1 - s.mark) : 0, at = [s.bx * Math.cos(lean) - s.by * Math.sin(lean), s.bx * Math.sin(lean) + s.by * Math.cos(lean)], b = w.p([FAR, 0, 0]); // on a phone the pair stands more upright
      if (open > 0) bentGalaxy(g, K, { c, at, r: BLUE, ring: RING * open }); else blueGalaxy(g, K, { c: [b[0] + at[0] * in1, b[1] + at[1] * in1], r: BLUE * lerp(1, 1.1, off), tip: lerp(1, 0.6, off), rot: -0.5 * off, glow: off });
      goldGalaxy(g, K, { c, r: 58 });
    }
    if (s.mark > 0.01) g.circle([s.bx, s.by], BLUE, { stroke: K.ink, width: 1.4, dash: [4, 6], alpha: 0.75 * s.mark });
    if (s.over > 0.01 && !tall) { const X = x1 - x0, Y = y1 - y0; g.with({ at: [x0 + X * 0.23, y0 + Y * 0.17], scale: [1, 0.36], alpha: s.over * off }, () => g.circle([0, 0], X * 0.42, { fill: g.radial([0, 0], X * 0.42, [[0, alpha(K.ground, 0.97)], [0.6, alpha(K.ground, 0.88)], [1, alpha(K.ground, 0)]]) })); }
  },
  notes: {
    answer: "A galaxy is heavy enough to bend the space around it. Light from another galaxy straight behind it follows that bend, so light that would have missed us turns toward us, over the top, underneath and around both sides. We see it come from every side at once, and that looks like a ring. This is called gravitational lensing.",
    meet: [["The eclipse of 1919", "Astronomers photographed stars close to the hidden Sun. They had moved outward a little, as Einstein had said they would, and when the result was read out he became famous within days."], ["The Cosmic Horseshoe", "A blue galaxy bent into an almost full circle around a red one. It was [found in 2007](https://doi.org/10.1086/524948) in pictures from a survey of the sky."], ["Weighing the dark", "The width of the ring, together with the distances to both galaxies, tells how heavy the one in front is. Part of that weight, and in some galaxies most of it, gives off no light at all. Astronomers call it dark matter."], ["A natural telescope", "The bent picture is also bigger and brighter, so astronomers use heavy galaxies to see ones too faint for any telescope alone."]],
    number: ["1.75″", "How far the Sun bends starlight that skims its edge, in seconds of arc. That is about the width of a dime seen from two kilometers away."],
    wrong: ["A gravitational lens works like a magnifying glass.", "A glass lens turns light most near its rim, and brings it all to one point. Gravity turns light most close to the middle, so there is no single bright point, and we get arcs and rings instead of a sharp picture."],
    about: { name: "Gravitational lens", wiki: "https://en.wikipedia.org/wiki/Gravitational_lens" }, see: ["spacetime/curved-spacetime", "optics/focus", "optics/mirage", "astronomy/eclipses"],
  },
};
