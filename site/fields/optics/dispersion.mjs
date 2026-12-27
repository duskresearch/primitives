// One prism, computed. Every color slows in the glass by its own amount, so every color turns by its own amount, twice.
// This glass parts the colors ten times as far as window glass does, and the words say so. The rest follows from Snell's law and,
// near the slant where a color can no longer leave, from Fresnel's. There are two benches: the prism, and a long block of glass
// past the edge of the page, which the camera travels to. On a phone the prism is turned by LEAN, so the colors run down the page.
import { P, TAU, add, clamp, dist, dot, easeIn, easeOut, lerp, perp, phase, rad, range, smooth, solve, sub, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, wavelength } from "../../engine/color.mjs";
import { block, crossing, glassIndex, halo, lens, lensAt, light, parallel, screen, screenAt, slab, solid, trace, wall } from "./parts.mjs";

const N = glassIndex(10), TIP = 125, BASE = 110, HALF = Math.tan(rad(30)) * TIP, AIM = 19.8, LEAN = rad(58); // HALF: from the middle of the prism to the face where the beam goes in
const rgbOf = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255), css = (q, a = 1) => `rgba(${q.map((v) => Math.round(clamp(v) * 255)).join()},${a.toFixed(3)})`;
const nmOf = (x) => 1000 / Math.sqrt(lerp(2.1, 5.95, x / 59)), COLORS = range(60, (i) => { const nm = nmOf(i), c = wavelength(nm); return { i, nm, c, rgb: rgbOf(c) }; });
const cross = (p, q) => p[0] * q[1] - p[1] * q[0], meets = (o, d, p, q) => { const v = sub(q, p); return cross(sub(p, o), v) / cross(d, v); }; // how far along the line from o toward d the ray from p through q crosses it
const leanOf = (s, tall) => (tall ? LEAN * (1 - s.pane) : 0);
/** The glass, cut across. tip: the angle at its top in degrees. pane 0-1 turns it into a sheet with parallel sides. */
function cut(tip, pane, lean) {
  const k = Math.tan(rad(tip) / 2), w = lerp(TIP * k, 20, pane), top = -Math.min(lerp(TIP, 250, pane), w / Math.max(k, 1e-6)), low = lerp(BASE, 54, pane), x = Math.max(0, w + top * k), y = w + low * k;
  return { w, lean, shape: (x < 0.4 ? [[0, top], [y, low], [-y, low]] : [[-x, top], [x, top], [y, low], [-y, low]]).map((p) => turn(p, lean)) };
}
/** The edges of the beam and its direction. It always meets the glass at the same height, `aim` degrees above level. */
const beam = ({ w, lean }, aim, r) => { const a = lean - rad(aim), d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], o = add(turn([-w, 0], lean), d, -760); return [add(o, n, -r), add(o, n, r), a]; };

/** Where things stand past the prism. First a card with a slit and a second prism, then a lens and a plain card where the colors meet again.
 *  Each has a way in from off the page and a way out. */
const OPEN = 9, TALL = 100, LOW = 88, WIDE = 92, benches = new Map(), DEEP = [-0.52 * WIDE, -0.32 * WIDE];
function bench(tall) {
  if (benches.has(tall)) return benches.get(tall);
  const lean = tall ? LEAN : 0, G = cut(60, 0, lean), axis = lean + rad(23.5), way = [Math.cos(axis), Math.sin(axis)], across = [-way[1], way[0]], out = (d, y = 0) => add(add(turn([HALF, 0], lean), way, d), across, y); // along the middle of the colors, and across
  const e = tall ? [-1, 0] : [0, 1], slit = out(tall ? 186 : 196), on = (u) => add(slit, e, u), face = wall(on(-TALL), on(TALL), { does: "screen" }), one = (nm, things) => parallel(...beam(G, AIM, 0), 1, [solid(G.shape, N), things], { nm })[0];
  const where = (p) => dot(sub(p, slit), e), landing = (nm) => where(one(nm, face).at(-1)), mid = out(tall ? 372 : 402, 4), second = [[0, -112], [116, 98], [-116, 98]].map((q) => add(turn(q, axis + rad(20)), mid));
  const glassAt = (come, gone) => lensAt({ at: add(add(out(262), tall ? [300, 0] : [0, 340], 1 - come), across, 400 * gone), dir: axis, f: 124, half: 66 }), L = glassAt(1, 0), meet = crossing(one(680, L), one(415, L));
  const B = { e, n: tall ? [0, 1] : [1, 0], k: tall ? -1 : 1, slit, on, where, landing, meet, glassAt, off: tall ? [330, 0] : [560, 0], prismAt: (come, gone) => second.map((p) => add(add(turn(p, (1 - come) * 0.5 + gone * 0.4, mid), tall ? [-430, -40] : [430, 60], 1 - come), tall ? [-430, -30] : [170, 330], gone)) }; benches.set(tall, B); return B;
}
const grip = (s, tall) => add(bench(tall).on(bench(tall).landing(s.nm)), DEEP, -1); // the near end of the slit

// The race: one wave of each color, side by side, going straight into a long block of glass
const LANES = range(9, (i) => COLORS[Math.round((i * 59) / 8)]), FACE = -150, STEP = 74;

/** Which colors leave the prism, and how far they turn, in words. A color that meets the far side at too steep a slant bounces off it. */
const NAMES = [[620, "red"], [592, "orange"], [570, "yellow"], [495, "green"], [450, "blue"], [0, "violet"]], turned = (s, nm) => { const i = rad(s.aim + s.tip / 2), q = N(nm) * Math.sin(rad(s.tip) - Math.asin(Math.sin(i) / N(nm))); return q > 1 ? null : Math.round(((i + Math.asin(q)) * 180) / Math.PI - s.tip); };
const told = (s) => { const all = [[655, "red"], [605, "orange"], [580, "yellow"], [530, "green"], [470, "blue"], [432, "violet"]].map(([nm, c]) => [c, turned(s, nm)]), out = all.filter((q) => q[1] !== null); return !out.length ? "no color gets through the far side" : out.length === 6 ? `red turns ${all[0][1]} degrees and violet ${all[5][1]}` : `${out.length > 1 ? `red to ${out.at(-1)[0]} get` : "only red gets"} through the far side, and the rest bounces off it`; };

export default {
  ask: "Where do a prism's colors come from?",
  live: true, still: 0.9,
  opening: { tip: 60, aim: AIM, r: 3.4, pane: 0, race: 0, near: 0, up: 330, slit: 0, nm: 655, meet: 0 },
  frame: [-300, -160, 700, 400], tall: [-150, -160, 330, 430],
  title: { set: { r: 3 }, frame: [-229, -140, 702, 439], room: [0, 0, 1, 1], tall: [-165, -165, 330, 560], tallRoom: [0, 0.04, 1, 0.9] },
  beats: [
    { say: "White light goes into clear glass. Every color comes out, red turned least and violet turned most.", at: "bl", set: { r: 2.6 }, room: [0, 0, 1, 1], frame: [20, -70, 560, 350], tall: [-90, 20, 240, 400] },
    { say: "Line up one wave of every color and send them into glass. In air they stay level. In glass red leads and violet falls behind.", at: "bl", set: { race: 1, up: 500 }, frame: [-430, -680, 760, 370], tall: [280, -240, 320, 510] },
    { say: "Light shakes the pale clouds of electrons in the glass, and that holds it back. Violet shakes fastest and moves them most, so it is held back most. The atoms are drawn far too big.", at: "bl", set: { race: 1, near: 1 }, frame: [-80, -442, 420, 217], tall: [328, 40, 224, 340] },
    { say: "Light that slows down at a slant turns. Violet slows most, so violet turns most, and inside the glass the colors start to part.", at: "bl", set: { r: 1.3, race: 1, near: 1 }, frame: [-130, -70, 260, 128], tall: [-104, -110, 196, 270] },
    { say: "The far side leans the other way, so every color turns farther the same way and the gaps grow. This is dispersion. Real glass parts the colors about ten times less than this.", at: "tr", room: [0, 0.05, 1, 1], set: { r: 1.3 }, frame: [30, -50, 190, 120], tall: [-24, 22, 120, 150] },
    { say: "A windowpane parts the colors too. But its two sides are parallel, so the second undoes the first. The colors leave together, as white light.", at: "l", set: { r: 2.1, tip: 0, pane: 1, aim: 34 }, frame: [-84, -82, 178, 164], tall: [-76, -110, 152, 210] },
    { say: "Let only red through a slit and into a second prism, as Isaac Newton did. It turns again and stays red. The glass adds no color. Slide the slit to try the others.", at: "bl", set: { r: 2.6, slit: 1 }, room: [0, 0.02, 1, 0.98], frame: [-90, -126, 760, 500], tall: [-150, -60, 300, 540] },
    { say: "A lens gathers the colors,\nand they make white again.", size: "l", at: "tr", set: { r: 4, meet: 1 }, room: [0, 0, 1, 1], frame: [205, -34, 420, 262], tall: [-44, 285, 250, 290] },
    { say: "The colors were in the beam from the start. The glass sorted them by how much it slows each one.", at: "tr", set: { r: 4, meet: 1 }, room: [0, 0.08, 1, 1], frame: [-36, -104, 740, 430], tall: [-140, -40, 290, 640] },
  ],
  play: { say: "Raise the beam until no color gets through the far side. Then pull in the corner until they all do.", at: "tr", patch: true, set: { r: 3.4, slit: 0, meet: 0 }, frame: [-250, -150, 640, 400], tall: [-170, -170, 340, 520] },
  handles: [
    { key: "nm", min: 432, max: 672, label: "Color that passes the slit, in nanometers", value: (s) => { const c = NAMES.find(([nm]) => s.nm >= nm)[1]; return `${c[0].toUpperCase()}${c.slice(1)} goes through the slit, and ${c} comes out of the second prism`; }, from: 7, to: 7, at: (s, env) => grip(s, env.tall), drag: (p, s, env) => { const B = bench(env.tall), u = clamp(B.where(add(p, DEEP)), B.landing(672), B.landing(432)); return solve((nm) => B.landing(nm) - u, 432, 672, 24); } },
    { key: "tip", min: 8, max: 60, label: "Angle at the tip of the prism, in degrees", value: (s) => `The tip is ${Math.round(s.tip)} degrees: ${told(s)}`, from: 10, at: (s, env) => turn([(TIP + BASE) * Math.tan(rad(s.tip) / 2), BASE], leanOf(s, env.tall)), drag: (p, s, env) => (2 * Math.atan(Math.max(0, turn(p, -leanOf(s, env.tall))[0]) / (TIP + BASE)) * 180) / Math.PI },
    { key: "aim", min: -6, max: 48, label: "Slant of the beam, in degrees", value: (s) => `The beam slants ${Math.abs(Math.round(s.aim))} degrees ${s.aim < 0 ? "down" : "up"}: ${told(s)}`, from: 10, at: (s, env) => { const l = leanOf(s, env.tall), a = l - rad(s.aim); return add(turn([-cut(s.tip, s.pane, 0).w, 0], l), [Math.cos(a), Math.sin(a)], env.tall ? -84 : -110); } },
  ],
  draw(g, s, env) {
    const { view: v, tall } = env, at = tall ? [440, 0] : [-100, -s.up];
    if (tall ? v[0] < 205 : v[3] > -150) prism(g, s, env);
    if (s.race > 0 && (tall ? v[2] > at[0] - 200 : v[1] < at[1] + 162)) g.with({ at }, () => race(g, s, env, at));
  },
  notes: {
    answer: "From the white light itself. White light like the Sun's holds every color at once. Glass slows each color by its own amount, red least and violet most, and light that slows at a slant turns. So each color leaves the prism in its own direction. The prism adds nothing. It sorts what was already there.",
    meet: [["Cut diamonds", "Diamond parts colors more strongly than glass does. Jewelers call the flashes of red and blue from a cut stone its fire."], ["Camera lenses", "A single lens focuses blue closer than red, so edges get colored fringes. Makers pair two kinds of glass so that the fringes cancel."], ["Starlight", "Spread a star's light into colors and thin dark lines appear in it. Each set of lines is the mark of one element, which is how we know what stars are made of."]],
    number: ["1.4°", "How far apart red and violet leave a real glass prism with a 60 degree tip. On a wall 4 meters away, the band is about 10 centimeters wide."],
    wrong: ["The prism turns white light into colors.", "It separates them. Send one color through a second prism and it stays that color. Bring all of them back together and you get white."],
    about: { name: "Dispersion", wiki: "https://en.wikipedia.org/wiki/Dispersion_(optics)" }, see: ["optics/refraction", "optics/rainbow", "color/additive-color", "chemistry/electron-shell"],
  },
};

/** Every color on its way through the glass and into whatever stands behind it. A and B are the edges of its ribbon, w its strength. Close to the
 *  slant where a color can no longer leave, Fresnel's law says how much still does (out). The rest bounces inside (back). */
function ways(glass, [a, b, dir], more) {
  const d = [Math.cos(dir), Math.sin(dir)], things = [glass, more], all = [], out = [], back = [], inside = ["through", "bounce"], route = (x, plan, p = P(a, b, 0.5)) => trace(p, d, things, { nm: nmOf(x), far: 1100, plan });
  for (const q of COLORS) {
    const send = (w, plan) => {
      const m = route(q.i, plan), edge = (p) => { const r = route(q.i, plan, p); let j = 0; while (j < m.on.length && r.on[j] === m.on[j]) j++; return j === m.on.length && j === r.on.length ? r : m.map((x, i) => (i <= j ? r[i] : add(x, sub(r[j], m[j])))); }; // both edges keep to the middle's route, so a ribbon never tears at a corner
      return { ...q, m, on: m.on, A: edge(a), B: edge(b), w };
    };
    const x = send(1), c = Math.abs(dot(unit(sub(x.m[2], x.m[1])), x.m.face[1])), n = N(q.nm), si = n * Math.sqrt(1 - c * c), ct = Math.sqrt(Math.max(0, 1 - si * si));
    const T = si >= 1 ? 0 : 1 - (((n * c - ct) / (n * c + ct)) ** 2 + ((c - n * ct) / (c + n * ct)) ** 2) / 2;
    all.push(x); if (T > 0.04) out.push({ ...x, w: Math.min(1, T * 1.06) }); if (T < 0.86) back.push(send(1 - T / 0.88, inside));
  }
  return { all: { list: all }, out: runs(out, route), back: runs(back, route, inside) };
}
/** Neighboring colors that meet the same faces. Where an edge cuts through the colors, the run ends with the light that grazes it: e0 and e1. */
const same = (p, q) => p.length === q.length && p.every((f, i) => f === q[i]);
function runs(list, route, plan) {
  const r = []; for (const x of list) {
    const p = r.at(-1), y = p?.list.at(-1); if (y && same(y.on, x.on)) { p.list.push(x); continue; }
    const q = { list: [x] }; r.push(q); if (y?.i !== x.i - 1) continue;
    const graze = (on, a, b) => { for (let k = 0; k < 10; k++) { const c = (a + b) / 2; same(route(c, plan).on, on) ? (a = c) : (b = c); } return route(a, plan); }; // from a, toward b
    p.e1 = graze(y.on, y.i, x.i); p.next = q.e0 = graze(x.on, x.i, y.i);
  }
  return r;
}
/** Behind the lens the colors cross. A bend that bends nothing goes in where the outer two meet, so each stretch of light runs one way across. */
function fold(run) {
  const x = run.list[0], n = x.m.length - 1, p = run.e0 ?? x.m, q = run.e1 ?? run.list.at(-1).m, o = x.on.length > 3 && run.list.length > 1 && crossing(p, q), v = sub(p[n], p[n - 1]); if (!o || dot(sub(o, p[n - 1]), v) < 0 || dot(sub(p[n], o), unit(v)) < 3) return run;
  const d = perp(unit(add(unit(v), unit(sub(q[n], q[n - 1]))))), put = (e) => e && [...e.slice(0, n), add(o, d, meets(o, d, e[n - 1], e[n])), e[n]];
  return { e0: put(run.e0), e1: put(run.e1), list: run.list.map((x) => ({ ...x, m: put(x.m), A: put(x.A), B: put(x.B), on: [...x.on.slice(0, n - 1), null, ...x.on.slice(n - 1)] })) };
}
/** at: where the two edges of each color's ribbon lie along a line across the light. Each of the COLORS stands for the band between its neighbors,
 *  so the sum below runs smoothly from one to the next. */
const bands = (list, at) => { const c = at.map(([p, q]) => (p + q) / 2), n = c.length - 1, [k, l] = at[(n + 1) >> 1] ?? [0, 0], h = Math.max(1e-6, Math.abs(k - l) / 2); return list.map((x, i) => { const p = i ? (c[i - 1] + c[i]) / 2 : c[0] - ((c[1] ?? c[0]) - c[0]) / 2, q = i < n ? (c[i] + c[i + 1]) / 2 : c[n] + (c[n] - (c[n - 1] ?? c[n])) / 2, w = Math.max(Math.abs(q - p), h / 12) / 2, soft = Math.max(h, w); return { rgb: x.rgb, w: (x.w * h) / soft, h: soft, lo: (p + q) / 2 - w, hi: (p + q) / 2 + w }; }); };
/** What lies on top of what at x: how many colors, and their mean. */
function pile(list, x) {
  let m = 0, r = 0, g = 0, b = 0; for (const q of list) { const k = Math.min(x + q.h, q.hi) - Math.max(x - q.h, q.lo); if (k > 0) { const w = (q.w * k) / (q.hi - q.lo); m += w; r += w * q.rgb[0]; g += w * q.rgb[1]; b += w * q.rgb[2]; } }
  return [m, m ? [r / m, g / m, b / m] : list.reduce((p, q) => (Math.abs(q.lo - x) < Math.abs(p.lo - x) ? q : p)).rgb];
}
const ends01 = (list) => [Math.min(...list.map((x) => x.lo - x.h)), Math.max(...list.map((x) => x.hi + x.h))];
const whiter = (look, c, m) => { const l = rgbOf(look.light), k = 0.9 * clamp((m / COLORS.length - 0.35) / 0.5); return c.map((v, i) => lerp(v, l[i], k)); }; // where nearly all the colors meet, they are white
/** One stretch of a run, from bend j - 1 to bend j, laid down as fine strips side by side. The color of a strip at each point along it is the sum of
 *  the colors that pass there, so the beam starts out white and parts by itself. all: every color that sets out with the run, wherever it ends. */
function stretch(g, look, run, j, all = run.list) {
  const own = run.list, e0 = run.e0, e1 = (j === 3 && run.next) || run.e1, n = all.length, from = all.indexOf(own[0]), a = own[0], b = own.at(-1), c = own[own.length >> 1], go = unit(sub(c.m[j], c.m[j - 1])), half = from + (own.length >> 1);
  const ends = [j - 1, j].map((i) => { // the line across the light at both ends of the stretch, and where every color crosses it
    const w = c.on[i - 1], [p, q] = dist(a.A[i], b.B[i]) > dist(a.B[i], b.A[i]) ? [a.A[i], b.B[i]] : [a.B[i], b.A[i]], v = !w || (!w.a && dist(p, q) < 0.01) ? perp(go) : unit(w.a ? sub(w.b, w.a) : sub(q, p)), d = cross(go, v) < 0 ? [-v[0], -v[1]] : v, o = w && !w.a ? p : c.m[i], at = (e) => meets(o, d, e[j - 1], e[j]);
    const every = all.map((x) => [at(x.A), at(x.B)]); return { o, d, at: every, soft: ends01(bands(all, every).slice(from, from + own.length)), cut: w === null ? [] : [e0, e1].map((e) => e && at(e)) };
  });
  const mean = ([p, q]) => (p + q) / 2, side = [0, 1].map((k) => Math.sign(ends.map((E) => (E.cut[k] == null ? 0 : E.cut[k] - mean(E.at[half]))).reduce((p, q) => (Math.abs(q) > Math.abs(p) ? q : p))));
  const wide = (t) => { const at = all.map((x, i) => [0, 1].map((k) => lerp(ends[0].at[i][k], ends[1].at[i][k], t))), w = Math.abs(at[n >> 1][0] - at[n >> 1][1]) + 1e-6, sp = Math.abs(mean(at[0]) - mean(at[n - 1])); return { t, at, w, sp }; };
  const [k0, k1] = [wide(0), wide(1)].map((M) => M.w + M.sp), marks = range(10, (i) => wide(Math.abs(Math.log(k1 / k0)) < 0.05 ? i / 9 : clamp((k0 * (k1 / k0) ** (i / 9) - k0) / (k1 - k0)))).map((M) => {
    const list = bands(all, M.at), lim = ends01(list.slice(from, from + own.length)); side.forEach((q, k) => { if (q) lim[q < 0 ? 0 : 1] = lerp(...ends.map((E) => E.cut[k] ?? E.soft[q < 0 ? 0 : 1]), M.t); });
    return { ...M, list, lo: Math.min(...lim), hi: Math.max(...lim), full: 0.95 * (1 / n + (M.sp * (1 - 1 / n)) / (Math.max(1, n - 1) * M.w)) };
  });
  const dot1 = 1 / (Math.abs(g.ctx.getTransform?.()?.a) || 1 / g.px), E = [marks[0], marks[9]], more = side.includes(1) ? 1.2 * dot1 : 0, K = Math.round(clamp(Math.max(...E.map((M) => M.hi - M.lo)) / g.px / 2.6, 8, 150)), pt = (e, u, lap = 0) => add(ends[e].o, ends[e].d, Math.min(lerp(E[e].lo, E[e].hi, u) + lap * dot1, E[e].hi + more));
  for (let k = 0; k < K; k++) {
    const u = (k + 0.5) / K, v = (k + 1) / K, tone = marks.map((M) => { const [m, q] = pile(M.list, lerp(M.lo, M.hi, u)); return [M.t, clamp(m * M.full * 1.5), whiter(look, q, m)]; });
    const lap = [0, 6].map((i) => Math.min(1.5, Math.max(...tone.slice(i, i + 4).map(([, a]) => (0.2 * a) / (1.001 - a))))); // strips overlap by a hair: as much light as the soft edges of two neighbors lose between them, so no seam shows
    const p = pt(0, k / K), q = pt(1, k / K), r = pt(1, v, lap[1]), o = pt(0, v, lap[0]); g.poly([[p, q, r], [p, r, o]], { fill: g.linear(P(p, o, 0.5), P(q, r, 0.5), tone.map(([t, full, c]) => [t, css(c, full)])) }); // two triangles, because a browser may drop a four-sided shape that starts with almost no width
  }
}
/** The soft glow along a straight beam that ends at q. */
function glowTo(g, look, p, q, wide, k) {
  const n = perp(unit(sub(q, p))), a = Math.atan2(q[1] - p[1], q[0] - p[0]), fall = range(9, (i) => [i / 8, alpha(look.light, i === 8 ? 0 : k * Math.exp(-((i * 0.325) ** 2) / 2))]);
  g.with({ blend: "screen" }, () => g.poly([add(p, n, -wide), add(q, n, -wide), add(q, n, wide), add(p, n, wide)], { fill: g.linear(add(q, n, -wide), add(q, n, wide), [...fall.map(([t, c]) => [0.5 - t / 2, c]).reverse(), ...fall.map(([t, c]) => [0.5 + t / 2, c])]) }).wedge(q, wide, a - Math.PI / 2, a + Math.PI / 2, { fill: g.radial(q, wide, fall) }));
}

function prism(g, s, { look, tall }) {
  const B = bench(tall), G = cut(s.tip, s.pane, leanOf(s, tall)), glass = solid(G.shape, N), sun = beam(G, s.aim, s.r), white = parallel(...sun, 2, [glass]), into = P(white[0][1], white[1][1], 0.5);
  // here: something stands behind the prism. swap: from the slit (0) to the lens (1). The slit closes, and the second prism leaves. In the dark
  // the plain card and the lens take their places. Then the card with the slit sinks out of the light and lets one color after another through
  const here = s.slit + s.meet, swap = here > 0 ? s.meet / here : 0, late = tall ? 0.24 : 0, slit = here > 0.04 + late && swap < 1, out = 1 - here;
  const come = phase(here, 0.04 + late, 0.5 + late), sink = phase(swap, 0.5, 1), open = OPEN * (1 - phase(swap, 0, 0.18)), u = B.landing(s.nm), C = add(add(B.slit, B.off, 1 - come), B.e, 520 * sink), at = (v) => add(C, B.e, v);
  const second = slit && here > 0.16 + late && swap < 0.46 && B.prismAt(phase(here, 0.16 + late, 0.66 + late * 0.7), phase(swap, 0.12, 0.46)), L = swap > 0.28 && here > 0.1 && B.glassAt(phase(swap, 0.28, 0.56), phase(out, 0.08, 0.9));
  const M = swap > 0.2 && here > 0.4 && add(B.meet, [tall ? 330 : 620, 0], 1 - phase(swap, 0.2, 0.52) + phase(out, 0, 0.6)), on = (v) => add(M, B.e, v), stop = slit && wall(at(-TALL), at(TALL), { does: "screen" }), end = M && wall(on(-LOW), on(LOW), { does: "screen" });
  const W = ways(glass, sun, [stop || [], L ? [L, L.mount] : [], end || []]), rays = L ? W.out.map(fold) : W.out, by = rays.filter((q) => q.list[0].on[2] !== stop);
  const legs = (set, run, a, b = 99) => { for (let j = a; j < Math.min(b, run.list[0].A.length); j++) stretch(g, look, run, j, set.flatMap((q) => q.list).filter((x) => x.A.length > j && run.list[0].on.slice(0, j - 1).every((f, i) => f === x.on[i]))); };
  const half = (k) => [[-4000, -k * g.px], [4000, -k * g.px], [4000, k * 4000], [-4000, k * 4000]].map(([p, q]) => add(at(p), B.n, q)), from = (list, j, o) => bands(list, list.map((x) => [x.A, x.B].map((e) => B.k * meets(o, B.e, e.at(j - 1), e.at(j))))); // where light lands on a card
  // the pane stands in a slot in its foot, which comes up to meet it. On a phone it comes from the side, clear of the words
  const low = 1 - phase(s.pane, 0.52, 1); if (low < 1) g.with({ at: tall ? [330 * easeIn((low - 0.2) / 0.8), 80 * smooth(low * 5)] : [0, 340 * low] }, () => slab(g, look, [[-36, 44], [-20.6, 44], [-20.6, 55], [20.6, 55], [20.6, 44], [36, 44], [36, 84], [-36, 84]], look.brass, { deep: 58, lean: -1, hatch: 4 }));
  if (M) card(g, look, B, on, [[-LOW, LOW]], { wide: 120, near: 0.5, dim: 0.42, foot: 34, spot: true, lit: from(rays.flatMap((q) => q.list).filter((x) => x.on.at(-1) === end), -1, M) });
  if (L && !tall) stand(g, look, L, L.at[1] + B.meet[1] + LOW + 34 - B.glassAt(1, 0).at[1]);
  if (L) lens(g, look, L, { part: "back" });
  if (slit) {
    past(g, s, look, glass, sun, B, { at, u, open, second });
    if (by.length) g.with({ clip: half(1) }, () => by.forEach((q) => legs(rays, q, 3))); // what passes the card goes on behind it
    if (L) lens(g, look, L, { part: "front" });
    card(g, look, B, at, [[-TALL, u - open / 2], [u + open / 2, TALL]], { wide: WIDE, near: 1, dim: 0.1, foot: 40, lit: by.length < rays.length ? from(rays.flatMap((q) => q.list), 3, C) : [] });
  }
  glowTo(g, look, P(...sun, 0.5), into, 40 + s.r * 9, 0.25);
  stretch(g, look, W.all, 2);
  for (const q of W.back) legs(W.back, q, 3);
  for (const q of rays) if (!slit) legs(rays, q, 3); else if (!by.includes(q)) legs(rays, q, 3); else g.with({ clip: half(-1) }, () => legs(rays, q, 3, 4));
  light(g, look, white, { only: (j) => j === 1, lines: 0.3 });
  g.glow(into, 30 + s.r * 5, look.light, 0.35);
  block(g, look, G.shape, { deep: 58, lean: -1 });
  if (L && !slit) lens(g, look, L, { part: "front" });
}
/** What holds the lens up: a post under its rim, on the same foot as the cards. y: the table. */
function stand(g, look, L, y) {
  const top = add(L.at, [-Math.sin(L.dir), Math.cos(L.dir)], L.half + 12), x = top[0] - 6, slot = (a, b, c, d, deep) => slab(g, look, [[a, b], [c, b], [c, d], [a, d]], look.iron, { deep, lean: -1 });
  g.shadow([x, y], 60, 9, 0.5); slot(x - 24, y - 12, x + 34, y, 40); slot(x - 3, top[1], x + 8, y - 10, 14);
}
/** A card on its stand, in one or two pieces, and the light that lands on it. */
function card(g, look, B, at, pieces, { wide, near, dim, foot, spot, lit }) {
  for (const [p, q] of pieces) {
    const S = screenAt({ a: at(B.k > 0 ? p : q), b: at(B.k > 0 ? q : p), wide, near });
    screen(g, look, S, { color: mix(look.bone, look.ground, dim), foot: B.k > 0 && q === pieces.at(-1)[1] ? foot : 0, show: (h, o) => lit.length && h.with({ at: [0, (-B.k * (p + q)) / 2] }, () => {
      const [a, b] = ends01(lit), piled = range(41, (i) => pile(lit, lerp(a, b, i / 40))), top = piled.reduce((p, q) => (q[0] > p[0] ? q : p)), k = top[0] / COLORS.length, c = [o.x, (a + b) / 2], [x0, x1] = spot ? [-13, 13] : [-62, 8];
      if (spot) h.circle(c, 60, { fill: h.radial(c, 60, range(7, (i) => [i / 6, css(whiter(look, top[1], top[0]), 0.8 * Math.sqrt(k) * (1 - i / 6) ** 2)])) });
      h.rect(o.x + x0, a, x1 - x0, b - a, { r: Math.min(7, (b - a) / 2), fill: h.linear([0, a], [0, b], piled.map(([m, c], i) => [i / 40, css(whiter(look, c, m), 0.94 * clamp(m / lerp(1.5, 0.6 * COLORS.length, spot ? k : 0)))])) });
    }) });
  }
}
/** Newton's test. The slit lets one color through, and a second prism turns that one again. */
function past(g, s, look, glass, [a, b, dir], B, { at, u, open, second }) {
  const plane = wall(at(-3000), at(3000), { does: "screen" }), ray = (nm) => trace(P(a, b, 0.5), [Math.cos(dir), Math.sin(dir)], [glass, plane], { nm }), miss = (nm) => dot(sub(ray(nm).at(-1), at(u)), B.e);
  if (open > 0.05 && miss(415) * miss(690) < 0) {
    const nm = solve(miss, 415, 690, 24), k = clamp(open / 6) * smooth((nm - 415) / 17) * smooth((690 - nm) / 12), c = wavelength(nm), r = ray(nm), d = unit(sub(r.at(-1), r.at(-2))), things = second ? solid(second, N) : [], thin = (v) => trace(at(u + v * open), d, things, { nm, far: 460 });
    halo(g, look, thin(0), { wide: 42, strength: 0.36 * k, color: c }); light(g, look, [thin(-0.5), thin(0.5)], { color: c, lines: 0, strength: 1.25 * k });
  }
  if (second) block(g, look, second, { deep: 58, lean: -1 });
}

/** The race, in its own coordinates. On a phone it runs down the page. near 0-1: the waves run off, the lanes of red and violet open, the
 *  atoms slide in as we go deeper, and light comes through and sets their electrons swinging. */
function race(g, s, { look, t, view, tall }, at) {
  const z = s.near, n = LANES.length, [v0, v1] = tall ? [view[1] - at[1], view[3] - at[1]] : [view[0] - at[0], view[2] - at[0]], x1 = Math.max(v1 + 60, 500), pt = (x, y) => (tall ? [y, x] : [x, y]), box = (x, y, w, h, o) => (tall ? g.rect(y, x, h, w, o) : g.rect(x, y, w, h, o)), part = smooth(z);
  const all = LANES.map((q, i) => { const pick = i === 0 || i === n - 1; return { ...q, n: N(q.nm), y: lerp(-124 + i * 31, i === 0 ? -56 : i === n - 1 ? 56 : (i - 4) * 1.9, part), h: lerp(26, pick ? 98 : 1.9, part), pick }; });
  for (const q of all) box(v0 - 5, q.y - q.h / 2, x1 - v0, q.h, { fill: q.c, alpha: lerp(0.15, q.pick ? 0.1 : 0.5, part) });
  const run = (t * 46) % STEP, x = (S, q) => FACE + (S < 0 ? S : S / q.n), push = easeIn(z / 0.6) * 1700;
  for (let S = run - STEP * 6 + push; S < 1100 && z < 0.6; S += STEP) {
    if (x(S, all[0]) < v0 - 40) continue;
    for (const q of all) g.with({ blend: "screen" }, () => { const X = x(S, q); box(X - 30, q.y - q.h / 2, 30, q.h, { fill: g.linear(pt(X - 30, 0), pt(X, 0), [[0, alpha(q.c, 0)], [1, alpha(q.c, 0.6)]]) }); box(X - 3, q.y - q.h / 2, 6, q.h, { r: 2.4, fill: mix(q.c, look.ink, 0.3) }); });
    g.line(all.map((q) => pt(x(S, q), q.y)), { stroke: look.ink, width: 1.4, alpha: 0.6 });
  }
  // how far the electrons swing follows from the slowing (n squared minus 1)
  if (z > 0.15) for (const [i, q] of all.filter((q) => q.pick).entries()) {
    const L = (q.nm / q.n) * 0.24, wave = (X) => Math.sin(((X - FACE - (t * 46) / q.n) / L) * TAU), swing = 11 * (q.n * q.n - 1), slide = (1 - easeOut((z - 0.15 - i * 0.07) / 0.6)) * (v1 - v0 + 60);
    const front = lerp(v0 - 10, v1 + 110, clamp((z - 0.42 - i * 0.07) / 0.5)), here = (X) => smooth((front - X) / 90);
    if (front > v0) g.beam(range(361, (i) => lerp(v0 - 5, Math.min(front, v1 + 5), i / 360)).map((X) => pt(X, q.y + 34 * here(X) * wave(X))), q.c, { thick: 2.6 });
    for (let K = Math.floor(v0 / 34) * 34; K < v1 + 20 - slide; K += 34) { const X = K + slide, p = pt(X, q.y + swing * here(X) * wave(X)); g.circle(p, 10.5, { fill: g.radial(p, 10.5, [[0, alpha(look.ink, 0.42)], [0.7, alpha(look.ink, 0.22)], [1, alpha(look.ink, 0.1)]]), stroke: look.ink, width: 1.3 }).circle(pt(X, q.y), 2.8, { fill: look.brass, stroke: look.edge, width: 0.8 }); }
  }
  block(g, look, [pt(FACE, -156), pt(x1, -156), pt(x1, 156), pt(FACE, 156)], { deep: 70, lean: -1 });
}
