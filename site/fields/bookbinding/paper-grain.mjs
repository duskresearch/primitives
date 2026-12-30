// Paper has a grain because its fibers lie mostly one way. Two strips cut from one sheet, along the grain and across it, bend, fold and turn differently.
// Units: 1 is about 1.5 mm. The droop is a real bent strip under its own weight (an elastica); across the grain the paper is taken as half as stiff.
import { clamp, gauss, hash, lerp, part, phase, rad, range, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { book, ream, rest } from "./parts.mjs";

const NONE = { px: 1, look: {} }, SX = 122, SY = 88, LEN = 140, HALF = 14, OVER = 118; // the sheet, a strip, and how much of it hangs past the edge
const fit = (yaw, pitch, pts, [l, t, r, b] = [0, 0, 0, 0]) => { const w = space(NONE, { yaw, pitch }), q = pts.map((p) => w.p(p)), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs) - l, y = Math.min(...ys) - t; return [x, y, Math.max(...xs) + r - x, Math.max(...ys) + b - y]; };
const slab = (x0, y0, z0, x1, y1, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));

// ---- the fibers of the sheet, each with a wild direction (in water) and a settled one (after the screen)
// More of them lie along the grain than across it, at many angles: most within 20 degrees or so, and one in eight any way at all.
const LIE = (i, k) => (hash(i, k) < 0.12 ? spread(i, k + 1) * 1.5 : gauss(i, k + 51) * 0.24);
const FIBERS = range(1650, (i) => ({ x: lerp(-158, 158, hash(i, 1)), y: lerp(-112, 112, hash(i, 2)), wild: (hash(i, 3) - 0.5) * Math.PI, calm: LIE(i, 9), len: 19 + 17 * hash(i, 5), bow: spread(i, 6) * 0.08, late: hash(i, 7), tone: Math.floor(hash(i, 8) * 3) }));
const curve = (f, a, x = f.x, y = f.y, n = 4) => range(n + 1, (k) => { const u = k / n - 0.5, l = u * f.len, h = f.bow * f.len * (1 - 4 * u * u); return [x + Math.cos(a) * l - Math.sin(a) * h, y + Math.sin(a) * l + Math.cos(a) * h]; });
const CALM = FIBERS.map((f) => curve(f, f.calm));

// ---- a strip of paper: s along it, a across it. Its fibers are the sheet's own, cut to the strip and sorted by the slice they lie in
const slices = (L, ridge) => [...new Set([...range(36, (i) => (L * i) / 35), ...(ridge ? range(17, (i) => L / 2 - 6.4 + 0.8 * i) : [])].map((v) => +v.toFixed(3)))].sort((a, b) => a - b);
function piece(S, half, lines) {
  const L = S.at(-1), ink = [];
  for (const { pts, tone } of lines) { // chop each fiber finely, and keep the runs that lie on the strip
    let run = []; const end = () => { if (run.length > 1) ink.push({ run, tone }); run = []; };
    for (let k = 1; k < pts.length; k++) { const [p, q] = [pts[k - 1], pts[k]], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); for (let i = k > 1 ? 1 : 0; i <= n; i++) { const u = [lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n)]; if (u[0] > 0.8 && u[0] < L - 0.8 && Math.abs(u[1]) < half - 0.85) run.push(u); else end(); } }
    end();
  }
  return { S, half, ink };
}
const STRIP = slices(LEN, true), FROM = { along: [-112, -58], across: [76, 72] };
const lines = (fn) => FIBERS.map((f, i) => ({ pts: CALM[i].map(fn), tone: f.tone }));
const ALONG = piece(STRIP, HALF, lines(([x, y]) => [x - FROM.along[0], y - FROM.along[1]])), ACROSS = piece(STRIP, HALF, lines(([x, y]) => [FROM.across[1] - y, x - FROM.across[0]]));
const LEAF = slices(100), leafLines = (turned) => range(430, (i) => { const a = 0.5 * LIE(i, 29) + (turned ? Math.PI / 2 : 0); return { pts: curve({ len: 19 + 17 * hash(i, 25), bow: spread(i, 26) * 0.08 }, a, hash(i, 21) * 100, (hash(i, 22) - 0.5) * 141), tone: Math.floor(hash(i, 28) * 3) }; });
const PAGE_ACROSS = piece(LEAF, 70.5, leafLines(false)), PAGE_ALONG = piece(LEAF, 70.5, leafLines(true));

/** The angle along a strip held at one end at angle a0 and bent by its own weight. q: weight x length cubed / stiffness. */
const bent = new Map();
function elastica(q, a0) {
  const key = q.toFixed(3) + "/" + a0.toFixed(3); if (bent.has(key)) return bent.get(key);
  const N = 40, run = (tip) => { let f = tip, k = 0; const o = [f]; for (let i = 0; i < N; i++) { k += (q * ((i + 0.5) / N) * Math.cos(f)) / N; f += k / N; o.push(f); } return o; };
  let lo = -Math.PI / 2, hi = a0; for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2; run(m).at(-1) < a0 ? (lo = m) : (hi = m); }
  const out = run(lo).reverse(); if (bent.size > 800) bent.clear(); bent.set(key, out); return out;
}
const read = (o, u) => { const v = clamp(u) * (o.length - 1), i = Math.min(o.length - 2, Math.floor(v)); return lerp(o[i], o[i + 1], v - i); };
/** The side view of a strip: points [x, z] for each slice, x = 0 where it leaves the edge. */
function profile(S, over, q, fold, crisp, a0 = 0) {
  const L = S.at(-1), hold = L - over, o = elastica(q, a0), dir = (s) => { const c = s < hold ? a0 : read(o, (s - hold) / over); return fold > 0 ? lerp(c, rad(61) * Math.tanh((L / 2 - s) / crisp), fold) : c; };
  const pts = [[-hold, 0]]; for (let i = 1; i < S.length; i++) { const m = 4, h = (S[i] - S[i - 1]) / m; let [x, z] = pts[i - 1]; for (let k = 0; k < m; k++) { const a = dir(S[i - 1] + (k + 0.5) * h); x += Math.cos(a) * h; z += Math.sin(a) * h; } pts.push([x, z]); }
  return pts;
}
/** The fibers in the coral paper: one third darker than it, two thirds paler. hi: 0 quiet, 1 as clear as they were in the water. */
const ink3 = (look, tone, t, hi) => ({ stroke: t ? mix(shade(tone, t - 1 ? 0.42 : 0.24), t - 1 ? look.paper : mix(look.sheet, look.paper, 0.62), hi) : shade(tone, -0.34), thick: lerp(0.55, t ? 0.95 : 0.7, hi), alpha: lerp(0.62, 1, hi), join: "round" });
/** Paints a strip or page. to(x, a, z) puts a point of it into the room. Parts that show their back are painted apart from parts that show their front, the far ones first. */
function paint(w, look, { S, half, ink }, prof, to, layer, hi = 0.3) {
  const g = w.g, eye = w.eye, n = S.length - 1;
  w.paint([0, 0, 0], () => {
    const at = (s, a) => { let i = 0, j = n; while (j - i > 1) { const m = (i + j) >> 1; if (S[m] <= s) i = m; else j = m; } const k = (s - S[i]) / (S[i + 1] - S[i]), p = prof[i], q = prof[i + 1]; return to(lerp(p[0], q[0], k), a, lerp(p[1], q[1], k)); };
    const parts = []; for (let i = 0; i < n; i++) {
      const c = [at(S[i], -half), at(S[i + 1] - 1e-6, -half), at(S[i + 1] - 1e-6, half), at(S[i], half)], u = c[1].map((v, k) => v - c[0][k]), v = c[3].map((q, k) => q - c[0][k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1, up = m[0] * eye[0] + m[1] * eye[1] + m[2] * eye[2] > 0;
      const q = { p: c.map((x) => w.p(x)), under: c.map((x) => w.p(x.map((v, k) => v - ((up ? 1 : -1) * 0.75 * m[k]) / l))), fill: w.tone(m.map((x) => (up ? x : -x) / l), look.sheet), d: w.depth(c[0].map((x, k) => (x + c[2][k]) / 2)) };
      if (parts.at(-1)?.up === up) { parts.at(-1).q.push(q); parts.at(-1).to = i + 1; } else parts.push({ up, q: [q], from: i, to: i + 1 });
    }
    for (const t of parts) t.d = t.q.reduce((a, q) => a + q.d, 0) / t.q.length;
    for (const { q, from, to: end } of parts.sort((a, b) => b.d - a.d)) {
      g.poly([q[0].under[0], ...q.map((c) => c.under[1]), ...q.map((c) => c.under[2]).reverse(), q[0].under[3]], { fill: shade(look.sheet, 0.34), stroke: look.edge, width: 1.2 }); // the thickness of the paper
      for (const { p, fill } of q) g.poly(p, { fill, stroke: fill, width: 0.9 });
      const tone = q[q.length >> 1].fill;
      for (let t = 0; t < 3; t++) { const L = []; for (const f of ink) if (f.tone === t) { const r = f.run.filter((u) => u[0] >= S[from] && u[0] <= S[end]); if (r.length > 1) L.push(r.map((u) => w.p(at(u[0], u[1])))); } if (L.length) g.line(L, ink3(look, tone, t, hi)); }
      g.line([[q[0].p[0], ...q.map((c) => c.p[1])], [q[0].p[3], ...q.map((c) => c.p[2])], ...(from ? [] : [[q[0].p[0], q[0].p[3]]]), ...(end === n ? [[q.at(-1).p[1], q.at(-1).p[2]]] : [])], { stroke: look.edge, width: 1.2 });
    }
  }, { layer });
}
const STIFF = 3.5, FLOPPY = 7, load = (over, k) => k * (over / 100) ** 3;
const cam = (s, env) => (env?.tall ? { yaw: s.yt, pitch: s.pt } : { yaw: s.yaw, pitch: s.pitch }); // a phone looks at the strips more from the front
const tip = (s, env) => { const p = profile(STRIP, s.over, load(s.over, FLOPPY), 0, 1).at(-1); return space(NONE, cam(s, env)).p([p[0], -22, p[1] + 0.6]); };

const O = { yaw: -30, pitch: 17, yt: -58, pt: 20, hiA: 0.42, hiL: 0.42, made: 3, over: OVER, fold: 0, bk: 0 }, TOP = { yaw: 0, pitch: 90, yt: -90, pt: 90 }, HANG = slab(-30, -38, -96, 116, 38, 8);

export default {
  ask: "These two strips were cut from one sheet of paper. Why does one droop more?",
  opening: O,
  frame: fit(-30, 17, HANG), tall: fit(-30, 17, HANG),
  title: { at: "tr", set: {}, frame: fit(-30, 17, slab(-8, -36, -92, 112, 36, 8), [0, 52, 0, 0]), tall: fit(-58, 20, slab(-14, -36, -92, 100, 36, 8), [0, 16, 0, 0]), room: [-0.04, 0.04, 0.9, 1.05], tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "Paper is made of fibers, mostly from wood. Here they float in water, much enlarged, and they point every way.", at: "bl", set: { ...TOP, made: 0 }, frame: [-62, -40, 124, 76], tall: [-34, -46, 68, 84], room: [0, 0, 1, 1] },
    { say: "The water drains away through a moving screen. It drags the fibers along, so more of them lie the way it moves than across it. That direction is the grain.", at: "bl", set: { ...TOP, made: 1 }, frame: [-86, -56, 172, 106], tall: [-46, -62, 92, 112], room: [0, 0, 1, 1] },
    { say: "The sheet dries with its grain inside. Cut one strip along the grain and one across it.", at: "r", set: { yaw: 0, pitch: 64, yt: -90, pt: 66, made: 2 }, frame: fit(0, 64, slab(-SX, -SY, 0, SX, SY, 0), [6, 6, 6, 30]), tall: fit(-90, 66, slab(-SX, -SY, 0, SX, SY, 0), [6, 6, 6, 8]) },
    { say: "Hold both by one end. In the near strip more fibers lie crosswise than lengthwise. It bends easily, in the spaces between them.", at: "r", room: [-0.1, 0.02, 0.62, 1.08], set: { yaw: -54, pitch: 20, yt: -64, pt: 22, hiA: 1 }, frame: fit(-54, 20, slab(-4, -38, -66, 56, 20, 4), [0, 10, 0, 0]), tall: fit(-64, 22, slab(-2, -38, -60, 58, 14, 4), [0, 12, 0, 0]) },
    { say: "To bend the far strip, you have to bend its fibers too.", size: "l", at: "tr", room: [-0.04, 0.08, 0.92, 1.06], set: { yaw: -30, pitch: 24, yt: -48, pt: 24, hiL: 1 }, frame: fit(-30, 24, slab(6, 4, -30, 82, 38, 2), [0, 14, 0, 0]), tall: fit(-48, 24, slab(4, -2, -44, 78, 38, 4)), tallRoom: [0, 0.2, 1, 1] },
    { say: "Fold them. The crease in the near strip slips between the fibers and comes out clean. In the far strip it has to break them, and the edge is rough.", at: "r", room: [0, 0.06, 0.66, 1], set: { yaw: -52, pitch: 24, yt: -64, pt: 24, fold: 1 }, frame: fit(-52, 24, slab(36, -40, 32, 66, 42, 64), [16, 0, 0, 0]), tall: fit(-64, 24, slab(34, -38, 0, 66, 38, 66)) },
    { say: "Bookbinders run the grain along the spine, as on the right. That page bends between its fibers and falls open. The page on the left would have to bend its fibers, so it stands up stiff.", at: "bl", set: { yaw: -14, pitch: 24, yt: -14, pt: 38, bk: 1 }, frame: fit(-14, 24, slab(-108, -76, 0, 108, 76, 78)), tall: fit(-14, 38, slab(-78, -76, 0, 78, 76, 84)) },
  ],
  play: { say: "Push the strips back until both stick out straight. Then pull until the near one gives up and hangs down.", at: "r", set: { yaw: -26, pitch: 14, yt: -56, pt: 18, over: 96, fold: 0, bk: 0 }, frame: fit(-26, 14, slab(-46, -38, -106, 116, 38, 10)), tall: fit(-56, 18, slab(-16, -38, -108, 100, 38, 10)) },
  handles: [{ key: "over", min: 24, max: 136, label: "How far the strips stick out", value: (s) => `${Math.round(s.over * 0.15)} centimeters past the edge`, from: 8, at: tip }],
  thumb: 0, strip: [1, 2, 4, 7],
  draw(g, s0, env) {
    // made: 0 fibers in water, 1 lined up on the screen, 2 a dry sheet with two strips cut, 3 the strips held at the edge of the pile
    const s = { ...s0, align: part(s0.made, 0, 1), wire: part(s0.made, 0, 1), dry: part(s0.made, 1, 1.62), cut: part(s0.made, 1.62, 2), lay: part(s0.made, 2, 3) };
    const { look } = env, w = space(g, cam(s, env)), gone = Math.max(phase(s.fold, 0, 0.5), phase(s.bk, 0, 0.4)), away = phase(s.bk, 0.12, 0.62), v = env.view;
    // ---- fibers in water, then on the screen, then under a skin of dry paper that grows from the left as the screen carries it along
    const off = phase(s.lay, 0, 0.45), sheet = off < 1 && s.fold < 1 && s.bk < 1;
    if (sheet) {
      const rest0 = 1 - phase(s.dry, 0.45, 1), M = (x, y) => w.p([x - 560 * off, y + 200 * off, 0]), alphaW = 1 - off;
      if (s.dry < 1) {
        if (s.wire > 0) { const edge = lerp(-230, 240, phase(s.wire, 0, 0.8)), roll = 40 * s.wire, d = 4.2, nx = range(110, (i) => -230 + i * d + (roll % d)).filter((x) => x < edge); g.line([...nx.map((x) => [M(x, -150), M(x, 150)]), ...range(72, (i) => [M(-230, -150 + i * d), M(edge, -150 + i * d)])], { stroke: mix(look.ground, look.steel, 0.3), thick: 0.55, alpha: 0.9 * alphaW * rest0, cap: "butt" }); }
        const pts = FIBERS.map((f, i) => { const k = phase(s.align, 0.3 * f.late, 0.62 + 0.38 * f.late); return k >= 1 ? CALM[i] : curve(f, lerp(f.wild, f.calm, k), f.x - 34 * (1 - k) * (0.4 + f.late), f.y + 5 * Math.sin(3 * k + 9 * f.late) * (1 - k)); });
        g.line(pts.filter((_, i) => i % 2).map((l) => l.map(([x, y]) => M(x + 0.5, y - 0.8))), { stroke: look.shadow, thick: 1.2, alpha: 0.35 * alphaW * rest0 });
        for (let t = 0; t < 3; t++) g.line(pts.filter((_, i) => FIBERS[i].tone === t).map((l) => l.map(([x, y]) => M(x, y))), { stroke: [mix(look.paper, look.ground, 0.42), mix(look.paper, look.ground, 0.16), look.paper][t], thick: 0.95, alpha: alphaW * rest0 });
      }
      if (s.dry > 0) {
        const e = lerp(-SX - 1, SX, phase(s.dry, 0, 0.92)), hole = phase(s.cut, 0, 0.12) > 0, ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => M(...p));
        const out = ring(-SX, -SY, e, SY), holes = hole ? [ring(FROM.along[0], FROM.along[1] - HALF, FROM.along[0] + LEN, FROM.along[1] + HALF), ring(FROM.across[0] - HALF, FROM.across[1] - LEN, FROM.across[0] + HALF, FROM.across[1])] : [], fill = w.tone([0, 0, 1], look.sheet);
        g.poly(out.map(([x, y]) => [x + 5, y + 7]), { fill: look.shadow, alpha: 0.45 * phase(s.dry, 0.6, 1) * alphaW });
        g.poly([out, ...holes], { fill, stroke: look.edge, width: 1.2, rule: "evenodd" });
        g.with({ clip: out }, () => { for (let t = 0; t < 3; t++) g.line(CALM.filter((_, i) => FIBERS[i].tone === t).map((l) => l.map(([x, y]) => M(x, y))), ink3(look, fill, t, 0.3)); });
        for (const h of holes) { g.poly(h, { fill: look.ground, stroke: look.edge, width: 1.2 }); const c = h.reduce((a, p, j) => (p[0] + p[1] < h[a][0] + h[a][1] ? j : a), 0); g.with({ clip: h }, () => g.line([h[(c + 3) % 4], h[c], h[(c + 1) % 4]], { stroke: look.shadow, thick: 7, alpha: 0.5 })); } // the cut edges at the top and left shade the hole
      }
    }
    // ---- the pile of paper they lie on, and the steel bar that holds them
    if (s.lay > 0 && gone < 1) {
      const low = -950 * (1 - phase(s.lay, 0.05, 0.7)) - 420 * gone, hi = 1100 * (1 - phase(s.lay, 0.6, 1)) + 300 * gone;
      ream(w, look, { at: [-76, 0, low - 115], W: 150, D: 104, count: 46, step: 2.5, loose: 0.7 });
      w.box({ at: [-15, 0, 1.6 + hi], size: [11, 86, 6.5], color: look.steel, layer: 3 });
      if (hi < 60) w.paint([-15, 0, 2], () => g.poly([[-14, -43, 1], [-5, -43, 1], [-5, 43, 1], [-14, 43, 1]].map((p) => w.p(p)), { fill: look.shadow, alpha: 0.35 * (1 - hi / 60) }), { layer: 2.6 });
    }
    // ---- the two strips
    if (s.cut > 0 && away < 1) for (const [k, P, y0, q, late] of [["along", ALONG, 22, STIFF, 0], ["across", ACROSS, -22, FLOPPY, 0.08]]) {
      const go = phase(s.lay, 0.22 + late, 0.8 + late), weigh = phase(s.lay, 0.72, 1), prof = profile(P.S, s.over, load(s.over, q) * weigh, s.fold, k === "along" ? 1.9 : 0.8), hold = LEN - s.over, up = phase(s.cut, 0.1, 1), turn = k === "across" ? -Math.PI / 2 : 0;
      const a = turn * (1 - go), ca = Math.cos(a), sa = Math.sin(a), sx = FROM[k][0] + (k === "along" ? -10 : 18) * up, sy = FROM[k][1] + (k === "along" ? -14 : -8) * up, ox = lerp(sx, -hold, go), oy = lerp(sy, y0, go), oz = lerp(0.2 + 15 * up, 0.6, go) + 46 * Math.sin(Math.PI * go) + 420 * away;
      const to = (x, b, z) => { const l = x + hold; return [ox + ca * l - sa * b, oy + sa * l + ca * b, oz + z]; }, side = (b) => (k === "across" ? -b : b);
      if (go < 0.02 && up > 0) w.paint([0, 0, 0], () => g.poly([[0, -HALF], [LEN, -HALF], [LEN, HALF], [0, HALF]].map(([l, b]) => w.p([ox + ca * l - sa * b, oy + sa * l + ca * b, 0])).map(([x, y]) => [x + 5, y + 4]), { fill: look.shadow, alpha: 0.4 * up * (1 - go / 0.02) }), { layer: 1.9 });
      paint(w, look, P, prof, (x, b, z) => to(x, b, z), k === "along" ? 2 : 2.2, k === "along" ? s.hiL : s.hiA);
      // the crease: clean where it runs between fibers, broken open where it crosses them
      const cr = phase(s.fold, 0.62, 1), j = P.S.findIndex((v) => v >= LEN / 2 - 0.01), top = prof[j]; if (cr > 0) w.paint([0, 0, 0], () => {
        const pt = (dx, b, dz) => w.p(to(top[0] + dx, b, top[1] + dz)), pale = mix(look.sheet, look.paper, 0.72);
        if (k === "across") { g.line([pt(0, -HALF, 0.1), pt(0, HALF, 0.1)], { stroke: shade(look.sheet, 0.4), thick: 0.45, alpha: cr }); return; }
        const N = 46, rim = (sgn, sd) => range(N + 1, (i) => { const b = lerp(-HALF, HALF, i / N), r = cr * (0.7 + 2.3 * hash(i, sd)); return pt(sgn * r, b, -r * 1.05); });
        g.poly([...rim(-1, 41), ...rim(1, 42).reverse()], { fill: pale, stroke: shade(look.sheet, -0.45), width: 0.9 });
        for (let i = 0; i < 74; i++) { const b = lerp(-HALF + 0.4, HALF - 0.4, hash(i, 43)), sgn = i % 2 ? 1 : -1, r = 0.5 + 2.2 * hash(i, 44), l = cr * (1.6 + 3.4 * hash(i, 45)), p = pt(sgn * r, b, -r), e = pt(sgn * (r - l * 0.5) , b + spread(i, 46) * 1.6, -r + l * (0.5 + 0.5 * hash(i, 47))); g.line([p, [lerp(p[0], e[0], 0.5) + spread(i, 48) * 0.5, lerp(p[1], e[1], 0.55)], e], { stroke: i % 3 ? look.paper : shade(look.sheet, 0.3), thick: 0.42, cap: "round" }); }
      }, { layer: k === "along" ? 2.1 : 2.3 });
    }
    // ---- the open book, with one page of each kind
    if (s.bk > 0) {
      const z = -760 * (1 - phase(s.bk, 0, 0.6)), fall = phase(s.bk, 0.68, 1);
      rest(w, look, [-128, -75, 128, 75], z - 6, { strength: 0.5 * phase(s.bk, 0.5, 0.75) });
      book(w, look, { pages: 0, mark: -1, first: null, lined: 1, at: [0, 0, z] });
      for (const [sd, P, q] of [[-1, PAGE_ACROSS, 5], [1, PAGE_ALONG, 10]]) {
        const prof = profile(P.S, 100, Math.max(0.05, q * fall), 0, 1, rad(78)).map(([x, y]) => [x, y]), floor = (x) => 23.6 * phase(x, 0, 22); for (const p of prof) p[1] = Math.max(p[1], floor(p[0]));
        if (fall > 0) w.paint([0, 0, 0], () => g.poly([[4, -70], [prof.at(-1)[0] + 4, -70], [prof.at(-1)[0] + 4, 70], [4, 70]].map(([x, y]) => w.p([sd * x, y, z + 23.2 * Math.min(1, x / 16)])), { fill: look.shadow, alpha: 0.28 * fall }), { layer: 4 });
        paint(w, look, P, prof, (x, b, h) => [sd * x, b, z + h + 1], sd < 0 ? 5 : 5.1, 0.62);
      }
    }
    w.done();
  },
  notes: {
    answer: "The fibers in a sheet of paper lie at many angles, but more of them run one way than any other. That way is called the grain. Bend a strip cut along the grain and you bend its fibers too. In a strip cut across it, more fibers lie crosswise. It bends between them and droops more.",
    meet: [
      ["Newspapers", "A full-size newspaper tears fairly straight from top to bottom. From side to side the rip wanders, because it keeps meeting fibers."],
      ["Damp paper", "A wet fiber swells in width far more than in length. So a damp sheet grows mostly across its grain, and a page glued the wrong way wrinkles."],
      ["Greeting cards", "Printers press a groove into heavy card before folding it. It keeps the fold from cracking when it has to cross the grain."],
    ],
    number: ["2×", "Machine-made paper is often about twice as stiff along the grain as across it."],
    wrong: ["Paper is the same in every direction.", "Handmade paper often has only a weak grain. Paper from a machine has a strong one, and you can feel it by bending a sheet first one way and then the other."],
    about: { name: "Paper", wiki: "https://en.wikipedia.org/wiki/Paper" }, see: ["joinery/grain", "textiles/grain", "bookbinding/folio", "textiles/felting"],
  },
};
