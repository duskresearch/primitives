import { clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { PAGE } from "./parts.mjs";

// A paperback standing on its spine, seen from the end. x runs through its thickness, z up the page, y away from you.
// Forty leaves, one unit thick each: five bundles of four folded sheets. The coral sheet is the inmost one of the middle bundle, leaves 19 and 20.
const [L, H] = PAGE, N = 40, HALF = N / 2, G = 2.4, CARD = 1.4, R90 = Math.PI / 2, coral = (i) => i === 19 || i === 20;
const LOOSE = { mill: 3.2, jaw: 0 }, GLUED = { ...LOOSE, rough: 1, glue: 1, pool: 1, cov: 0, wrap: 1 };

export default {
  ask: "Why do old paperbacks lose their pages?",
  opening: { yaw: 26, pitch: 18, mill: -1, jaw: 1, loose: 0, rough: 0, glue: 0, pool: 0, cov: 1, wrap: 0, th: 0, w: 5, crack: 0, coat: 0, tp: 0 },
  frame: [-74, -140, 136, 162], tall: [-82, -160, 122, 190],
  title: { at: "tl", set: { jaw: 0, cov: 0, wrap: 1, coat: 1, yaw: 0, pitch: 15, th: 180, w: 60, crack: 0.62 }, frame: [-106, -156, 212, 166], tall: [-62, -166, 124, 186], room: [0.3, 0.28, 1.04, 1.02], tallRoom: [0, 0.17, 1, 1] },
  beats: [
    { say: "Bundles of folded sheets are stacked side by side and clamped, with all the folds at the bottom.", at: "r", set: {} },
    { say: "A spinning cutter shaves the folds off.", at: "l", set: { mill: 0.53, yaw: 0, pitch: 0 }, frame: [-25, -22, 50, 38], tall: [-22, -34, 34, 46] },
    { say: "Each fold was all that joined one page to another. The coral sheet is now two loose leaves, and so is every other sheet.", at: "l", set: { ...LOOSE, loose: 1, yaw: 22, pitch: 16 }, frame: [-72, -84, 104, 134], tall: [-64, -104, 88, 152] },
    { say: "Up close, the cut edges are scratched rough. Tiny fibers of paper stick out.", at: "bl", set: { ...LOOSE, rough: 1, yaw: 0, pitch: 0 }, frame: [-7, -4.6, 14, 8], tall: [-3.4, -7, 6.8, 9.4] },
    { say: "Hot glue wets the fibers and climbs a little way between the pages. As it cools it hardens around them and holds on.", at: "bl", flood: "glue", set: { ...LOOSE, rough: 1, glue: 1, yaw: 0, pitch: 0 }, frame: [-7, -4.6, 14, 8], tall: [-3.4, -7, 6.8, 9.4] },
    { say: "While the glue is still hot, a paper cover is pressed on and folded up around the sides.", at: "l", set: { ...GLUED, wrap: 0.66, yaw: 0, pitch: 12, tp: 14 }, frame: [-80, -126, 160, 144], tall: [-66, -142, 132, 172] },
    { say: "Open the book, and each page hangs on by one thin edge.", size: "l", at: "bl", set: { ...GLUED, th: 150, w: 6, yaw: 0, pitch: 7 }, frame: [-40, -40, 80, 55], tall: [-29, -56, 58, 64] },
    { say: "The glue has to bend every time. Old glue turns stiff and cracks, and then nothing holds the page. Its other half was cut free along with the fold.", at: "br", set: { ...GLUED, th: 180, w: 5, crack: 1, yaw: 0, pitch: 11 }, frame: [-80, -104, 160, 118], tall: [-52, -140, 104, 150] },
  ],
  play: { say: "This glue is old. Swing the cover open, and stop before it cracks.", at: "tl", set: { ...GLUED, th: 96, w: 6, crack: 0, yaw: 0, pitch: 13, tp: 24 }, frame: [-122, -134, 244, 144], tall: [-68, -132, 178, 168] },
  handles: [{ key: "th", min: 0, max: 180, label: "How far the book is open", value: (s) => `${Math.round(s.th)} degrees, and the glue ${s.th > 150 ? "has cracked" : s.th > 146 ? "starts to crack" : "holds"}`, from: 9,
    at: (s, env) => { const w = space({ px: 1, look: env.look }, { yaw: s.yaw, pitch: s.pitch + (env.tall ? s.tp : 0) }), k = spine(s), e = cover(k, s).at(-1); return w.p([e[0], 0, e[1]]); },
    drag: (p) => (2 * Math.atan2(p[0] - 6, Math.max(0, -p[1])) * 180) / Math.PI }],
  thumb: 0, strip: [2, 3, 5, 8],
  draw(g, s0, env) {
    const { look } = env, s = env.hands ? { ...s0, crack: Math.max(s0.crack, phase(s0.th, 146, 176)) } : s0, w = space(g, { yaw: s.yaw, pitch: s.pitch + (env.tall ? s.tp : 0) });
    const k = spine(s), P = ([x, z], y = 0) => w.p([x, y, z]), ex = w.eye[0], ez = w.eye[2], near = 1 / g.px, close = clamp((near - 22) / 30);
    const lead = 46 - 92 * s.mill + (s.mill < 0 ? 110 * s.mill ** 2 : 0), glued = s.glue > 0.8 || s.coat > 0, fall = s.coat > 0 ? -230 * s.cov : 0, card = mix(look.cloth, look.ground, 0.16), paper = (i) => (coral(i) ? look.sheet : shade(look.paper, -0.05 * hash(i, 3)));
    g.flood(look.ground); // the words over the glue are on glue, but the paper behind stays blue
    // every leaf: where it starts on the spine, and the way it points
    const leaves = range(N, (i) => {
      const u = i - HALF + 0.5, slip = s.loose * (coral(i) ? (i === 19 ? 19 : 41) : 15 * hash(i, 11) ** 2), out = i === 20 ? 30 * s.crack ** 1.5 : 0, f = k.phi(u), b = k.at(u, out - slip), lean = i === 20 ? 0.32 * s.crack : 0;
      const n = Math.abs(f) + lean > 0.01 ? 7 : 1, pts = [b]; for (let j = 0; j < n; j++) { const q = f + (f * 0.16 * Math.cos(f) + lean) * ((j + 0.5) / n), p = pts[j]; pts.push([p[0] + (Math.sin(q) * L) / n, p[1] + (Math.cos(q) * L) / n]); }
      return { i, u, f, pts, c: paper(i) };
    });
    const ribbon = (pts, c, y1 = H, y0 = 0) => {
      for (let j = 0; j + 1 < pts.length; j++) { const [a, b] = [pts[j], pts[j + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [(b[1] - a[1]) / d, 0, -(b[0] - a[0]) / d]; if (n[0] * ex + n[2] * ez < 0) n = n.map((v) => -v); const f = w.tone(n, c); g.poly([P(a, y0), P(b, y0), P(b, y1), P(a, y1)], { fill: f, stroke: f, width: 0.8 }); }
      g.line([[P(pts.at(-1), y0), P(pts.at(-1), y1), ...[...pts].reverse().slice(1).map((q) => P(q, y1))], ...(s.loose > 0 ? [[P(pts[0], y0), P(pts[0], y1)]] : [])], { stroke: look.edge, width: 0.9, alpha: 0.85 });
    };
    const side = (f) => Math.cos(f) * ex - Math.sin(f) * ez > 0, cov = cover(k, s), nb = 2, hasCover = s.cov < 1, floor = -G - CARD;
    if (hasCover) { const far = Math.max(...cov.map((q) => Math.abs(q[0]))), m = P([0, floor - 230 * s.cov], H * 0.42); g.shadow([m[0] + 4, m[1] + 3], far + 14, 14 + H * 0.46 * Math.sin((s.pitch * Math.PI) / 180), 0.6 * (1 - phase(s.cov, 0, 0.3))); }
    jaw(g, w, look, 1, s.jaw);
    const tip = (q) => { const [a, b] = q.pts.slice(-2), d = Math.hypot(b[0] - a[0], b[1] - a[1]), v = [(b[0] - a[0]) / d, 0, (b[1] - a[1]) / d]; if (v[0] * ex + v[2] * ez <= 0) return; const e = [v[2] * 0.47, -v[0] * 0.47], A = [b[0] - e[0], b[1] - e[1]], B = [b[0] + e[0], b[1] + e[1]]; g.poly([P(A), P(B), P(B, H), P(A, H)], { fill: w.tone(v, shade(q.c, -0.06)), stroke: shade(q.c, -0.5), width: 0.6 }); };
    if (hasCover) { const [l, r] = [cov.slice(0, nb).reverse(), cov.slice(-nb)]; ribbon(l, card, H); if (!side(k.phi(HALF)) || s.wrap < 0.98) ribbon(r, card, H); }
    let m = leaves.findIndex((q) => !side(q.f)); if (m < 0) m = N;
    for (const q of leaves.slice(0, m)) if (q.i === 0 || !same(q, leaves[q.i - 1]) || q.i === m - 1 || coral(q.i)) { ribbon(q.pts, q.c); tip(q); } else tip(q);
    for (const q of leaves.slice(m).reverse()) { ribbon(q.pts, q.c); tip(q); }
    if (lead > -HALF && ex < 0 && s.th < 20) for (let j = 0; j < 6; j++) { const f = [j, j + 1].map((v) => (v / 6) * R90), lift = 9 * phase(s.th, 0, 20), q = f.map((v) => [-16 - 4 * Math.cos(v), lift - 1 - 4 * Math.sin(v)]), t = w.tone([-Math.cos(f[0]), 0, -Math.sin(f[0])], look.paper); if (!j) g.poly([P([-20, lift]), P(q[0]), P(q[0], H), P([-20, lift], H)], { fill: t, stroke: t, width: 0.8 }); g.poly([P(q[0]), P(q[1]), P(q[1], H), P(q[0], H)], { fill: t, stroke: t, width: 0.8 }); }

    // from here on, the end of the book: everything is cut through at the plane nearest you
    const arc = (off, n = 60) => range(n + 1, (j) => k.at(-HALF + (j / n) * N, off));
    if (hasCover) {
      if (s.th > 4) { const a = arc(-G - CARD), z = Math.min(a[0][1], a.at(-1)[1]); g.poly([...a, [a.at(-1)[0], z], [a[0][0], z]].map((q) => P(q)), { fill: g.linear(P([0, z + 14]), P([0, z]), [[0, look.shadow], [1, shade(look.ground, -0.3)]]) }); }
      g.line(cov.map((q) => P(q)), { stroke: look.edge, thick: CARD + 2.4 * g.px, join: "round", cap: "butt" }).line(cov.map((q) => P(q)), { stroke: shade(card, 0.14), thick: CARD, join: "round", cap: "butt" });
    }
    const glue = shade(look.glue, 0.02), wet = mix(look.glue, look.thread, 0.62), rise = 1.5 * phase(s.glue, 0.8, 1);
    if (glued) { const body = [...arc(s.th > 0 ? 0.9 : 0.05), ...arc(-G).reverse()].map(([x, z]) => P([x, z + fall])); g.poly(body, { fill: g.linear(P(k.at(0, 1)), P(k.at(0, -G)), [[0, shade(wet, 0.14)], [1, shade(wet, -0.12)]]), stroke: look.edge, width: 1.1 }); }
    if (s.glue > 0 && s.pool < 1) pool(g, look, P, 0.5 - 150 * (1 - s.glue) ** 4 - 420 * s.pool ** 1.6, env.view);
    if (s.th > 0 && s.th < 20 && lead > -HALF) folds(g, look, P, near, 9 * phase(s.th, 0, 20));
    if (s.th > 0) {
      const all = leaves.map((q) => q.pts.map((p) => P(p))), b = phase(s.th, 0, 14);
      g.line(all, { stroke: look.edge, thick: lerp(0.9 + 0.6 * g.px, 1 + 0.5 * g.px, b), cap: "butt" }); leaves.forEach((q, i) => g.line(all[i], { stroke: shade(q.c, 0.1), thick: lerp(0.9, 0.86, b), cap: "butt" }));
    } else {
      // between the pages: glue that has climbed, highest where it touches the paper
      if (rise > 0) for (let i = 0; i <= N; i++) { const x = i - HALF, z = rise * (0.72 + 0.5 * hash(i, 41)); g.poly([[x - 0.3, -0.3], [x - 0.3, z + 0.2], [x - 0.12, z + 0.02], [x, z - 0.05], [x + 0.12, z + 0.02], [x + 0.3, z + 0.2], [x + 0.3, -0.3]].map((q) => P(q)), { fill: wet }); }
      const big = clamp((near - 8) / 10), front = lerp(32, -16, s.rough);
      const shapes = [];
      for (const { u, pts, c, i } of leaves) {
        const z0 = pts[0][1], z1 = pts.at(-1)[1], r = clamp((u - front) / 1.6), thin = lerp(0.45, 0.37, r), jag = range(9, (j) => [u + thin * (1 - j / 4), z0 + r * 0.42 * hash(i * 9 + j, 21)]);
        shapes[i] = [[u - 0.45, z0 + 2.4], [u - 0.45, z1], [u + 0.45, z1], [u + 0.45, z0 + 2.4], ...jag].map((q) => P(q)); g.poly(shapes[i], { stroke: look.edge, width: 0.7 + 1.7 * big });
      }
      for (const { u, pts, c, i } of leaves) {
        const z0 = pts[0][1], r = clamp((u - front) / 1.6), thin = lerp(0.45, 0.37, r);
        if (close > 0 && r > 0) g.line(range(26, (j) => { const x = u + (hash(i * 31 + j, 22) - 0.5) * 2 * thin, l = r * (0.18 + 0.62 * hash(i * 31 + j, 23) ** 1.6), a = (hash(i * 31 + j, 24) - 0.5) * 1.5, e = (hash(i * 31 + j, 25) - 0.5) * 0.7; return range(6, (v) => { const t = v / 5; return P([x + l * (Math.sin(a) * t + e * t * t * 0.6), z0 + 0.34 - (l + 0.2) * Math.cos(a * 0.8) * t]); }); }), { stroke: shade(c, 0.12), thick: 0.035, alpha: close, cap: "round" });
        g.poly(shapes[i], { fill: g.linear(P([u - 0.45, 0]), P([u + 0.45, 0]), [[0, shade(c, 0.1 + 0.06 * big)], [0.4, shade(c, 0.1 - 0.1 * big)], [1, shade(c, 0.1 - 0.26 * big)]]) });
        if (close > 0) g.line(range(30, (j) => { const x = u + (hash(i * 37 + j, 26) - 0.5) * 0.62, z = z0 + 0.35 + hash(i * 37 + j, 27) * 9; return [P([x, z]), P([x + (hash(j, 28) - 0.5) * 0.12, z + 0.3 + hash(i + j, 29) * 0.9])]; }), { stroke: shade(c, -0.34), width: 0.8, alpha: 0.26 * close });
      }
      if (s.rough > 0 && s.rough < 1) scratch(g, look, P, front, -260 * (1 - phase(s.rough, 0, 0.36)));
    }
    if (lead > -HALF && s.th === 0) g.with({ clip: [[-60, 0], [lead, 0], [lead, -30], [-60, -30]].map((q) => P(q)) }, () => folds(g, look, P, near));
    if (s.crack > 0) { const c = 2.6 * s.crack, q = (u, off) => P(k.at(u, off)); g.poly([q(-0.55 * c, 1), q(-0.2 * c, 0.2), q(-0.6 * c, -0.7), q(-0.15 * c, -1.5), q(-0.3 * c, -G), q(0.35 * c, -G), q(0.2 * c, -1.6), q(0.62 * c, -0.8), q(0.3 * c, 0.1), q(0.6 * c, 1)], { fill: look.shadow, stroke: look.edge, width: 1 }); }
    if (hasCover && side(k.phi(HALF)) && s.wrap >= 0.98) ribbon(cov.slice(-nb), card, H);
    jaw(g, w, look, -1, s.jaw);
    if (s.mill > -0.96 && s.mill < 3.1) cutter(g, look, P, lead, near);
  },
  notes: {
    answer: "In most paperbacks the folds of the paper are cut off, so every page is a loose leaf. Only a strip of glue holds it, by one thin edge. The glue bends each time the book opens. With age it can turn stiff and crack, and then the page comes free. Binders call this perfect binding.",
    meet: [["The top of the spine", "Look down on it. Rows of little loops mean folded sheets. Straight lines, with every page on its own, mean the folds were cut off."], ["Notepads", "A pad of paper is bound the same way, with glue that stays soft and weak, so each sheet peels off."], ["Paperbacks that keep their folds", "In some, the folds are slit in places and not cut off. The glue runs in through the slits, and each page stays joined to its other half."], ["Magazines with a flat spine", "Thick magazines are glued. Thin ones are folded and stapled."]],
    number: ["0.1 mm", "About how thick a page is. That is all the edge the glue has to hold on to, along the full height of the page."],
    wrong: ["Hardbacks are sewn and paperbacks are glued.", "Many hardbacks are glued in this same way, with a stiff cover around them. A few paperbacks are sewn."],
    about: { name: "Bookbinding", wiki: "https://en.wikipedia.org/wiki/Bookbinding" }, see: ["bookbinding/saddle-stitch", "bookbinding/kettle-stitch", "bookbinding/case"],
  },
};
const same = (a, b) => Math.abs(a.f - b.f) < 1e-3 && Math.abs(a.pts[0][1] - b.pts[0][1]) < 1e-3;

/** The glued spine as a bending strip. th: how far the book is open, w: how much of the spine shares the bend (small: all of it in the middle).
 *  phi(u) is how far the strip has turned at u, which is also how far that leaf leans. at(u, off): a point off units above the strip. */
function spine(s) {
  const half = (s.th * Math.PI) / 360, top = Math.tanh(HALF / s.w), phi = (u) => (half * Math.tanh(u / s.w)) / top, D = 0.25, M = 90, pts = [[0, 0]];
  for (let j = 0; j < M; j++) { const f = phi((j + 0.5) * D); pts.push([pts[j][0] + Math.cos(f) * D, pts[j][1] - Math.sin(f) * D]); }
  const on = (u, off) => { const j = clamp(Math.abs(u) / D, 0, M - 0.001), n = Math.floor(j), t = j - n, x = lerp(pts[n][0], pts[n + 1][0], t) * Math.sign(u), z = lerp(pts[n][1], pts[n + 1][1], t), f = phi(u); return [x + Math.sin(f) * off, z + Math.cos(f) * off]; };
  const drop = -G - CARD - Math.min(on(HALF, -G - CARD)[1], on(HALF, 0)[1] - (G + CARD) * Math.sin(half) ** 4);
  return { phi, at: (u, off) => { const q = on(u, off); return [q[0], q[1] + drop]; } };
}
/** The middle line of the cover: one board, around the spine, and the other. wrap: 0 lies flat, 1 folded up against the pages. */
function cover(k, s) {
  const e = HALF + CARD / 2, a = s.wrap * R90, dz = -230 * s.cov, arm = (j) => { const f = k.phi(j * HALF), c = k.at(j * e, -G - CARD / 2), d = [j * Math.cos(f) * Math.cos(a) + Math.sin(f) * Math.sin(a), -j * Math.sin(f) * Math.cos(a) + Math.cos(f) * Math.sin(a)], len = L + G + 1; return [c, [c[0] + d[0] * len, c[1] + d[1] * len]]; };
  const [l0, l1] = arm(-1), [r0, r1] = arm(1); return [l1, l0, ...range(41, (j) => k.at(-HALF + (j / 40) * N, -G - CARD / 2)), r0, r1].map(([x, z]) => [x, z + dz]);
}
/** The folds at the bottom of five bundles, before they are cut off. */
function folds(g, look, P0, near, up = 0) {
  const P = ([x, z]) => P0([x, z + up]);
  for (let b = 0; b < 5; b++) for (let q = 3; q >= 0; q--) { // outer sheet first
    const cx = (b - 2) * 8, c = b === 2 && q === 0 ? look.sheet : shade(look.paper, -0.05 * hash(b * 4 + q, 5)), arc = (r) => [[cx - r, 0.3], ...range(25, (j) => [cx - r * Math.cos((j / 24) * Math.PI), -1 - r * Math.sin((j / 24) * Math.PI)]), [cx + r, 0.3]].map((v) => P(v));
    g.poly([...arc(q + 0.95), ...arc(q + 0.05).reverse()], { fill: g.linear(P([cx, 0]), P([cx, -5]), [[0, shade(c, 0.08)], [1, shade(c, -0.14)]]) }).line([arc(q + 0.95), arc(q + 0.05)], { stroke: look.edge, width: near > 14 ? 1.1 : 0.6 });
  }
}
/** The clamp: a steel jaw on each side. */
function jaw(g, w, look, k, on) {
  if (on <= 0) return; const x0 = k * 20.2 + k * 360 * (1 - phase(on, 0.55, 1)) ** 1.5, x1 = x0 + k * 11, z0 = 44, z1 = 82, y0 = -9, y1 = H + 9, c = shade(look.steel, -0.1), e = { stroke: look.edge, width: 1.2 }, q = (x, y, z) => w.p([x, y, z]), X = w.faces([1, 0, 0]) ? Math.max(x0, x1) : Math.min(x0, x1), n = w.faces([1, 0, 0]) ? [1, 0, 0] : [-1, 0, 0];
  const f = w.tone(n, c); g.poly([q(X, y0, z0), q(X, y1, z0), q(X, y1, z1), q(X, y0, z1)], { fill: g.linear(q(X, 0, z1), q(X, 0, z0), [[0, shade(f, 0.12)], [1, shade(f, -0.18)]]), ...e }).poly([q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)], { fill: shade(c, 0.4), ...e }).poly([q(x0, y0, z0), q(x1, y0, z0), q(x1, y0, z1), q(x0, y0, z1)], { fill: g.linear(q(x0, y0, z1), q(x1, y0, z0), [[0, shade(c, 0.05)], [1, shade(c, -0.3)]]), ...e });
  for (const z of [53, 73]) { const p = q((x0 + x1) / 2, y0, z); g.circle(p, 2.6, { fill: shade(c, 0.2), stroke: look.edge, width: 1 }).line([[p[0] - 1.5, p[1] - 1], [p[0] + 1.5, p[1] + 1]], { stroke: look.edge, width: 1.1 }); }
}
/** The cutter: a flat steel wheel seen edge on, with teeth around its rim. It turns as it travels. */
function cutter(g, look, P, lead, near) {
  const R = 36, cx = lead + R, st = look.steel, box = (x0, z0, x1, z1, o) => g.poly([P([x0, z0]), P([x1, z0]), P([x1, z1]), P([x0, z1])], o), grad = g.linear(P([cx - R, 0]), P([cx + R, 0]), [[0, shade(st, -0.05)], [0.22, shade(st, 0.42)], [0.45, st], [1, shade(st, -0.45)]]);
  // crumbs of paper thrown off where it bites
  for (let j = 0; j < 90; j++) { const x = 21 - hash(j, 51) * 42, age = x - lead; if (age < 0 || age > 60) continue; const v = 0.35 + hash(j, 52), p = [lead - age * v * 0.9 + (hash(j, 54) - 0.5) * 3, -2 - age * 0.25 * hash(j, 53) - 0.028 * age * age * (0.6 + hash(j, 55))], f = hash(j, 56) * 6 + age * 0.2, r = 0.35 + 0.6 * hash(j, 57), c = Math.abs(x) < 2 ? look.sheet : look.paper; g.line(range(5, (i) => { const a = f + i * 0.5; return P([p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]); }), { stroke: look.edge, thick: 0.42 + 1.6 * g.px }).line(range(5, (i) => { const a = f + i * 0.5; return P([p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]); }), { stroke: shade(c, 0.06), thick: 0.42 }); }
  box(cx - 9, -90, cx + 9, -6, { fill: grad, stroke: look.edge, width: 1.3 }); box(cx - R + 1.2, -6.4, cx + R - 1.2, -1.9, { fill: grad, stroke: look.edge, width: 1.4 });
  const T = 26, spin = lead * 0.09; range(T, (i) => (i / T) * 2 * Math.PI + spin).filter((a) => Math.cos(a) > -0.02).sort((a, b) => Math.cos(a) - Math.cos(b)).forEach((a) => { const x = cx + R * Math.sin(a), h = 2.1 * Math.max(0.16, Math.cos(a)); g.poly([[x - h, -4.4], [x - h, -0.5], [x - h * 0.55, 0], [x + h * 0.5, -1.9], [x + h * 0.6, -4.4]].map((q) => P(q)), { fill: shade(st, 0.32 * -Math.sin(a) + 0.1), stroke: look.edge, width: 1.1 }); });
}
/** The scratching tool: a row of fine points dragged along the cut edges. */
function scratch(g, look, P, x, dz) {
  const st = look.steel, W = 30, n = 64, top = range(n * 2 + 1, (j) => [x - W + (j / (n * 2)) * W, dz + (j % 2 ? 0.5 : -0.25)]);
  g.poly([...top, [x, dz - 40], [x - W, dz - 40]].map((q) => P(q)), { fill: g.linear(P([x, dz]), P([x, dz - 7]), [[0, shade(st, 0.25)], [1, shade(st, -0.4)]]), stroke: look.edge, width: 1.2 });
}
/** Hot glue in its bath, rising to the pages. */
function pool(g, look, P, z, [x0, , x1]) {
  const wet = mix(look.glue, look.thread, 0.62), a = x0 - 20, b = x1 + 20, u = g.px * 60;
  g.poly([[a, z], [b, z], [b, z - 400], [a, z - 400]].map((q) => P(q)), { fill: g.linear(P([0, z]), P([0, z - u * 9]), [[0, shade(wet, 0.14)], [0.1, wet], [0.44, look.glue], [1, look.glue]]) });
  g.line([P([a, z]), P([b, z])], { stroke: shade(wet, 0.6), width: 2, alpha: 0.8 });
}
