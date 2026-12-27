// A row of dashes is one thread, waving over and under two layers of cloth. Its path is so straight that the cloth can slide along it into folds.
import { clamp, lerp, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import { cloth, cut as cutEnd, dusk, needle, stitch, yarn } from "./parts.mjs";

// ---- The cloth is counted in stitches (u, along the line) and runs from -E to E. v is the distance from the line: up the page is plus.
const G = 40, E = 13, TH = 5, PER = G / TH, T = 12, r = 4, LEAST = 0.6; // one stitch, half the cloth, one fine thread, threads per stitch, both layers, half the thread, the tightest gather
/** Cloth doesn't stretch. Squeezed to c of its length, a stitch of cloth must rise in a fold this high. */
const RISE = range(101, (i) => { const c = lerp(0.5, 1, i / 100), w = G * c; let lo = 0, hi = 40; for (let k = 0; k < 24; k++) { const a = (lo + hi) / 2; let L = 0; for (let j = 0; j < 40; j++) L += (w / 40) * Math.hypot(1, ((a * Math.PI) / w) * Math.cos(((j + 0.5) / 40) * Math.PI)); L > G ? (hi = a) : (lo = a); } return i === 100 ? 0 : lo; });
const rise = (c) => { const f = clamp((c - 0.5) * 200, 0, 100), i = Math.min(99, Math.floor(f)); return lerp(RISE[i], RISE[i + 1], f - i); };
const over = (i) => (((i % 2) + 2) % 2 === 0); // the thread lies on top of the cloth here

/** The shape of the cloth for one setting: at(u, v) gives [x, height]. */
function shape(s) {
  const p = s.pull * phase(1 - s.rows, 0.4, 1), near = (i) => { const d = i + 0.5 - s.eye; return s.ride * smooth(clamp((d + 2.7) / 2.5)) * smooth(clamp(4.9 - d)); }; // around the needle the cloth is bunched up
  const c = range(E * 2, (k) => Math.min(lerp(1, LEAST, p), lerp(1, 0.72, near(k - E)))), xs = [0]; c.forEach((v) => xs.push(xs.at(-1) + v * G)); const x0 = xs[E]; for (let i = 0; i < xs.length; i++) xs[i] -= x0;
  const calm = p === 0 && s.ride === 0, X = (u) => { const f = clamp(u + E, 0, E * 2), i = Math.min(E * 2 - 1, Math.floor(f)); return lerp(xs[i], xs[i + 1], f - i) + (u < -E ? (u + E) * G : u > E ? (u - E) * G : 0); };
  const at = (u, v) => { if (calm) return [u * G, 0]; const k = 0.85 * smooth(clamp(Math.abs(v) / 300)), i = clamp(Math.floor(u + E), 0, E * 2 - 1), f = u + E - i; const b = clamp(u + E - 0.5, 0, E * 2 - 1.001), j = Math.floor(b); return [lerp(X(u), u * G, k), (over(i - E) ? -1 : 1) * rise(lerp(lerp(c[j], c[j + 1], smooth(b - j)), 1, k)) * Math.sin(Math.PI * clamp(f))]; }; // one fold grows out of the last, without a crease
  return { p, c, X, at, calm, lift: (i) => Math.max(0, T / 2 + r * 0.85 - rise(c[clamp(i + E, 0, E * 2 - 1)])) };
}
// ---- A pattern where every line, across and down, is a plain running stitch. Only the side it starts on changes.
const ACROSS = [1, 0, 0, 0, 0, 1, 0], LEFT = -8, WIDE = 17, LOW = -2, TALL = 6, DOWN = range(WIDE + 1, (i) => [0, 1, 1, 0, 1, 0, 0, 1, 0, 1][(i + LEFT + 13) % 10]);
function pattern(g, look, k, sy, s) {
  const line = (n, on, from, to, order) => { const a = phase(k, order * 0.6, 0.4 + order * 0.6) * n; for (let i = 0; i < Math.min(n, a); i++) if (on(i)) { const p = from(i), q = to(i); stitch(g, look, [p[0], p[1] * sy], [q[0], q[1] * sy], { r, cloth: look.linen, to: clamp(a - i) }); } };
  ACROSS.forEach((b, j) => { const y = -(LOW + j) * G, o = s["a" + j], x = (i) => clamp(i + o, 0, WIDE); if (LOW + j) line(WIDE, (i) => over(i + LEFT + b) && x(i + 1) - x(i) > 0.3, (i) => [(LEFT + x(i)) * G + 1, y], (i) => [(LEFT + x(i + 1)) * G - 1, y], j / 7); });
  DOWN.forEach((b, j) => { const x = (LEFT + j) * G; line(TALL, (i) => over(i + b), (i) => [x, -(LOW + i) * G - 1], (i) => [x, -(LOW + i + 1) * G + 1], (j + 0.5) / 18); });
}

/** Where the grip of a line sits: on its first stitch in sight. */
const first = (j, view) => { const c = Math.max(LEFT, Math.ceil((view[0] + 14) / G)); return over(c + ACROSS[j]) ? c : c + 1; };

export default {
  ask: "A row of stitches looks like separate dashes. So what holds the cloth together?",
  opening: { tilt: 90, cut: 0, pull: 0, eye: 16, ride: 0, rows: 0, deep: 520, a0: 0, a1: 0, a3: 0, a4: 0, a5: 0, a6: 0 },
  frame: [-110, -60, 220, 120], tall: [-75, -90, 150, 170],
  title: { set: { rows: 1, eye: 0.35 }, frame: [-230, -176, 460, 268], tall: [-92, -176, 250, 268], at: "bl", flood: "linen", low: { frame: [54, -156, 460, 300] } },
  beats: [
    { say: "A needle goes down through the cloth and comes up again, over and over. It leaves a row of blue dashes behind.", at: "bl", flood: "linen", set: { eye: 0.5, tilt: 58, ride: 1 }, frame: [-150, -62, 292, 110], tall: [-58, -96, 190, 180] },
    { say: "Cut the cloth along the line and look from the side. There are two layers, and they bunch up on the straight needle.", at: "bl", set: { eye: 0.5, tilt: 0, cut: 1, ride: 1, deep: 260 }, frame: [-46, -46, 204, 92], tall: [-14, -70, 152, 150] },
    { say: "Pull the needle through, and the dashes are one long thread.", at: "tr", size: "l", set: { tilt: 0, cut: 1, ride: 1, deep: 260 }, frame: [-110, -50, 220, 96], tall: [-66, -62, 132, 130] },
    { say: "On top it presses both layers down. Underneath it presses both up. Caught between, they can't come apart.", at: "tl", set: { tilt: 0, cut: 1, ride: 1, deep: 260 }, frame: [-42, -26, 88, 50], tall: [-34, -34, 68, 68] },
    { say: "Nothing ties the thread down, though. Hold it tight and push the cloth along it, and the cloth slides into folds. That is how a skirt gets its fullness.", at: "bl", set: { pull: 0.85, tilt: 60, deep: 165 }, frame: [-400, -165, 800, 325], tall: [-215, -300, 430, 620] },
    { say: "Tie off both ends and the thread can't pull out. Every line here is one thread, across or down, pressing the layers together from above and from below.", at: "br", flood: "linen", set: { rows: 1 }, frame: [-330, -172, 700, 262], tall: [-150, -176, 300, 268] },
  ],
  play: { say: "Slide a line along by one stitch, and squares open and close. Two moves are enough to lose every square.", at: "bl", flood: "linen", set: { rows: 1 }, frame: [-330, -172, 700, 262], tall: [-128, -176, 256, 268] },
  handles: [6, 5, 4, 3, 1, 0].map((j) => ({ key: "a" + j, min: 0, max: 1, step: 1, glide: true, from: 7, label: `Line ${7 - j} from the top, moved along by a stitch`, value: (s) => ((s["a" + j] > 0.5) === !!ACROSS[j] ? "Its first stitch lies on top" : "Its first stitch lies underneath"), at: (s, env) => [(first(j, env.view) + 0.5 + s["a" + j]) * G, -(LOW + j) * G] })),
  draw(g, s, env) {
    const { look, view } = env, S = shape(s), a = rad(s.tilt), up = Math.cos(a) < 1e-6 ? 0 : Math.cos(a), sy = Math.sin(a), page = (u, v, z = 0) => { const [x, h] = S.at(u, v); return [x, -(h + z) * up - v * sy]; };
    const u0 = Math.max(-E, Math.floor(view[0] / G / Math.min(...S.c)) - 2), u1 = Math.min(E, Math.ceil(view[2] / G / Math.min(...S.c)) + 2), SIZE = lerp(1.1, 1.2, s.ride), fine = 0.34 * phase(sy, 0.25, 0.75), deep = s.deep * (env.tall && s.deep < 260 ? lerp(1, 1.95, clamp((260 - s.deep) / 95)) : 1), away = 900 * (Math.max(0, s.cut - 0.3) / 0.7) ** 2, behind = s.cut > 0 && up > 0.5; // behind: seen from low down, the far half stands behind the cut and the thread
    const drawn = (k, f) => (over(k) ? 1 : -1) * S.lift(k) * smooth(clamp(Math.sin(Math.PI * clamp(f)) * 1.9)); // how high the thread lies above the middle of the cloth
    /** Where the thread, or the needle, comes through the top of the cloth: this far into stitch i, and as far before its end. */
    const pierce = (i) => { if (up < 0.01) return 0; let f = 0.02; while (f < 0.4 && drawn(i, f) - S.at(i + f, 0)[1] < T / 2 - 1.6) f += 0.01; return f * clamp(up / 0.35); };
    const hole = (i, f, m) => { const [x, h] = S.at(m > 0 ? i + f : i + 1 - f, 0); return [x + m * 1.2 * (1 - clamp(up / 0.35)), -(h + T / 2) * up]; };
    const dark = (p) => g.ellipse(p, 3.4, 4.9 * sy, { fill: dusk(look, look.linen, 0.9), alpha: phase(sy, 0.55, 0.82) }), sink = (p, m) => up > 0.02 && sy > 0.05 && g.ellipse([p[0] - m * 0.9, p[1] + 0.4], 2, r * 0.98 * sy + 0.4, { fill: look.edge, alpha: 0.6 * clamp(up / 0.35) * phase(sy, 0.55, 0.82) }); // the hole, and the dark that the thread sinks into
    /** One half of the cloth, seen from above: the weave, then the light and shade on its folds. */
    const sheet = (v0, v1, dy) => g.with({ at: [0, dy] }, () => {
      if (sy < 0.002) return; const n = Math.round(Math.abs(v1 - v0) / TH), K = S.calm ? 1 : 10, steps = E * 2 * K, side = (v) => range(steps + 1, (i) => page(-E + i / K, v, T / 2)), edge = (m) => range(13, (i) => page(m * E, lerp(v0, v1, i / 12), T / 2)), rim = [...side(v0), ...edge(1), ...side(v1).reverse(), ...edge(-1).reverse()];
      if (deep < 480) g.with({ at: [9, 13] }, () => g.poly(rim, { fill: look.shadow, alpha: 0.2 * phase(480 - deep, 0, 200) }));
      cloth(g, look, { cols: E * 2 * PER, rows: n, map: (i, j) => page(i / PER - E, lerp(v0, v1, j / n), T / 2), clip: rim, fine, bends: S.calm ? 8 : 104, detail: 19 });
      const near = phase(TH / g.px, 19, 28) * phase(sy, 0.5, 1); if (near > 0) g.poly(rim, { fill: look.linen, alpha: 0.5 * near }); // up close the weave steps back behind the thread
      if (!S.calm) for (let i = Math.max(0, (u0 + E) * 10), V = range(8, (j) => lerp(v0, v1, j / 7)), lap = (0.3 * g.px) / G; i < (u1 + E) * 10; i++) { // each strip of a fold, lighter or darker as it faces the light or turns from it
        const ua = -E + i / 10, ub = ua + 0.1, k = V.map((v) => { const [xa, ha] = S.at(ua, v), [xb, hb] = S.at(ub, v); return (hb - ha) / Math.max(0.5, xb - xa); }), most = k.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0); if (Math.abs(most) < 0.02) continue;
        const A = V.map((v) => page(ua, v, T / 2)), B = V.map((v) => page(ub + lap, v, T / 2)); g.poly([...A, ...B.reverse()], { fill: g.linear([0, A[0][1]], [0, A[7][1]], k.map((q, j) => [clamp((A[j][1] - A[0][1]) / (A[7][1] - A[0][1] || 1)), alpha(most > 0 ? look.wool : look.shadow, (most > 0 ? 0.6 : 0.46) * Math.tanh(Math.abs(q) * 0.8))])) });
      }
      const outer = v0 === 0 ? side(v1) : side(v0); g.line([outer, edge(-1), edge(1)], { stroke: look.edge, width: 1.3 }); if (s.cut > 0) g.line(v0 === 0 ? side(v0) : side(v1), { stroke: look.edge, width: 1.3, alpha: phase(s.cut, 0, 0.12) });
      if (deep < 480) g.line(range(steps + 1, (i) => page(-E + i / K, v1 - Math.sign(v1) * 9, T / 2)), { stroke: dusk(look, look.linen, 0.75), width: 1, dash: [5, 4], alpha: phase(480 - deep, 0, 200) }); // the hem
    });
    if (s.cut < 1 && !S.calm && up > 0.02) g.poly([...range(E * 20 + 1, (i) => page(-E + i / 10, -deep, T / 2)), ...range(E * 20 + 1, (i) => page(E - i / 10, -deep, -T / 2))].map(([x, y]) => [x, y + away]), { fill: dusk(look, look.linen, 0.4), stroke: look.edge, width: 1.2 });
    if (behind) sheet(deep, 0, 0);
    // ---- the cut edge: two layers, each with its own threads
    if (s.cut > 0 && up > 0.02) g.with({ scale: [1, up] }, () => {
      const spot = (u, off) => { const [x, h] = S.at(u, 0), [x1, h1] = S.at(Math.min(E, u + 0.02), 0), [x0, h0] = S.at(Math.max(-E, u - 0.02), 0), d = (h1 - h0) / Math.max(0.01, x1 - x0), l = Math.hypot(1, d); return [x - (off * d * 0.8) / l, -(h + off * lerp(1, 1 / l, 0.5))]; };
      const k = (u1 - u0) * PER; g.poly([...range(k * 2 + 1, (i) => spot(u0 + i / PER / 2, T / 2 - 1.7)), ...range(k * 2 + 1, (i) => spot(u1 - i / PER / 2, 1.7 - T / 2))], { fill: dusk(look, look.linen, 0.62) });
      for (const [mid, warp, weft] of [[-T / 4, dusk(look, look.linen, 0.3), dusk(look, look.linen, 0.42)], [T / 4, look.wool, look.linen]]) {
        const wave = (f) => range(k * 6 + 1, (i) => spot(u0 + i / PER / 6, mid + 2 * Math.cos((i / 6) * Math.PI - Math.PI / 2 + f * Math.PI)));
        yarn(g, look, wave(1), { r: 0.9, color: dusk(look, weft, 0.3) }); for (let i = 0; i < k; i++) cutEnd(g, look, spot(u0 + (i + 0.5) / PER, mid), 1.25, warp); yarn(g, look, wave(0), { r: 0.95, color: weft });
      }
    });
    // ---- the thread: all of it first, then, over the cloth, the parts that lie on top
    const last = Math.min(s.eye, E), pts = [], marks = {}; let L = 0;
    const put = (p) => { if (pts.length) L += Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]); pts.push(p); };
    put([S.X(-E) - 900, 0]); const M = 24, a0 = Math.max(-E, u0), end = Math.min(last, u1 + 1);
    for (let i = 0; i <= Math.ceil((end - a0) * M); i++) { const u = Math.min(end, a0 + i / M), k = Math.min(E - 1, Math.floor(u + 1e-9)), f = u - k, near = s.eye < E ? smooth(clamp((s.eye - u) * 2.5)) : 1, z = drawn(k, f) * near; put([S.X(u), -z * up]); if (i % M === 0) marks[Math.round(u)] = L; }
    if (last === E && u1 === E) put([S.X(E) + 900, 0]);
    const plain = s.tilt > 89.9 && S.calm, needleAt = [S.X(s.eye), 0], sew = s.eye < E + 1, full = { r, color: look.yarn };
    if (s.cut > 0 || !S.calm) { yarn(g, look, pts, full); if (sew) needle(g, look, needleAt, [1, 0], { size: SIZE }); }
    if (!behind) sheet(deep, 0, 0); if (s.cut < 1) sheet(0, -deep, away);
    const sewn = part(s.rows, 0.6, 1); if (sewn > 0) pattern(g, look, sewn, sy, s);
    for (let i = Math.ceil(a0); i < end; i++) {
      if (!over(i)) continue; const xa = S.X(i), xb = Math.min(S.X(i + 1), S.X(end)), stop = i + 1 <= end;
      const f0 = pierce(i), A = hole(i, f0, 1), B = hole(i, f0, -1), l0 = marks[i] ?? 0, l1 = marks[i + 1] ?? L; if (sy > 0.05) { dark(A); if (stop) dark(B); }
      if (plain && stop) stitch(g, look, [xa + 1, 0], [xb - 1, 0], { r, cloth: look.linen }); else yarn(g, look, pts, { ...full, from: lerp(l0, l1, f0), to: stop ? lerp(l1, l0, f0) : L, shadow: 2.5 * phase(sy, 0.2, 0.5) });
      if (!(plain && stop)) { sink(A, 1); if (stop) sink(B, -1); }
    }
    if (last === E) { if (u1 === E) yarn(g, look, pts, { ...full, from: marks[E] }); if (a0 === -E) yarn(g, look, pts, { ...full, to: marks[-E] }); }
    if (sew) { const show = []; for (let i = Math.floor(s.eye); i < s.eye + 7; i++) if (over(i)) { const f = (u) => clamp(((S.X(u) - needleAt[0]) / SIZE + 14) / 110, 0, 1); const f0 = pierce(i); show.push([i <= s.eye ? 0 : f(i + f0), f(i + 1 - f0)]); for (const [u, m] of [[i, 1], [i + 1, -1]]) if (sy > 0.05 && u > s.eye && S.X(u) < needleAt[0] + 96 * SIZE) dark(hole(i, f0, m)); } needle(g, look, needleAt, [1, 0], { size: SIZE, show }); }
  },
  notes: {
    answer: "The dashes are one thread. It passes over the cloth, down through both layers, along underneath and up again. On top it presses the layers down, and below it presses them up, so they can't come apart. Only its ends are fastened. Hold the thread tight and the cloth slides along it into folds.",
    meet: [
      ["Mended work clothes", "In northern Japan, farming families sewed layers of worn cloth together with rows of running stitch. It is called sashiko, and it made them warmer and stronger."],
      ["Old saris", "In Bengal, worn saris are laid on top of each other and quilted with running stitch into soft blankets called kantha."],
      ["A tailor's fitting", "The long white stitches on a half-made jacket are loose running stitches, called basting. One pull at the end of the thread takes them out."],
      ["A gathered skirt", "Two rows of running stitch are pulled up until a wide piece of cloth fits a narrow waistband."],
    ],
    number: ["1", "Thread in the whole line. The dashes on the back fill the gaps between the dashes on the front."],
    wrong: ["Each stitch is tied in place.", "Only the ends of the thread are fastened. Everything between them is free to slide, which is why a loose thread in a hem puckers the cloth when you tug it."],
    about: { name: "Running stitch", wiki: "https://en.wikipedia.org/wiki/Running_stitch" }, see: ["textiles/backstitch", "textiles/plain-weave", "textiles/lockstitch"],
  },
};
