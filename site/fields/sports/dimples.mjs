import { TAU, clamp, hash, lerp, mod, part, phase, rad, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { BALLS, SUN, ball, blades, fly, mown, push, trail } from "./parts.mjs";
import { stream } from "./_dimples.mjs";

// Two golf balls, one smooth and one dented, in centimeters. First a whole hole, 205 meters long, then the air around each ball, then the last millimeters next to its skin.
const R = BALLS.golf.r, VIEW = { yaw: 0, pitch: 30 }, HIT = 70, HERO = [0, -5.3], OTHER = { wide: -15.7, tall: -19.4 }, PACE = 16; // HERO: the ball the page follows. OTHER: how high a smooth one flies beside it. PACE: meters a second for each cm the balls move over the page
const shot = (kind) => fly({ kind, from: [0, 0, 6.13], v: [HIT * 100 * Math.cos(rad(11)), 0, HIT * 100 * Math.sin(rad(11))], spin: [0, -280, 0] }), FAR = shot("golf"), SHORT = shot("smooth"), LAND = FAR.end.p, HOLE = [LAND[0] + 420, 260], SPLASH = LAND[0] - SHORT.end.p[0]; // the page is laid out around the spot where the dented ball comes down, until it dives to the smooth one in the pond, SPLASH cm behind it
const dive = (k) => (Math.exp(-7 * k) - Math.exp(-7)) / (1 - Math.exp(-7)); // it slides over in step with the zoom
// How the air behaves at each speed. Next to a ball it turns rough, and holds on, once the ball is fast enough: near 80 km/h with dents, and only near 440 km/h without.
const calm = { dented: (v) => phase(v, 15, 29), smooth: (v) => phase(v, 108, 128) };
const cling = (kind, v) => lerp(80, kind === "dented" ? 115 : 121, calm[kind](v)), slip = (kind, v) => lerp(0.5, kind === "dented" ? 0.25 : 0.1, calm[kind](v));
const drag = (kind, v) => 0.5 * 1.2 * Math.PI * (R / 100) ** 2 * slip(kind, v) * v * v; // newtons
const DENTS = 30, DEEP = 0.055, rim = (a, dent) => { const u = (mod(a / (360 / DENTS) + 0.5, 1) - 0.5) / 0.4; return Math.abs(u) < 1 ? R - DEEP * dent * (1 - u * u) : R; };
const close = (c, a, h = 0) => [c[0] + (R + h) * Math.cos(rad(a)), c[1] - (R + h) * Math.sin(rad(a))]; // a: degrees around the ball, from its front, over the top

export default {
  ask: "Why does a golf ball have dimples?",
  live: true, still: 0.3,
  opening: { dark: 1, hit: 1, v: HIT, dent: 1, pair: 0, cut: 0, skin: 0, drag: 0, far: 0, veil: 0, was: 0, wet: 1 },
  frame: [-12, -21.4, 17, 11.4], tall: [-8, -23, 12, 15],
  title: { set: { dark: 0, hit: 0, wet: 0 }, frame: [-4.6, -7.1, 6.15, 3.9], tall: [-1.75, -8, 3.5, 4.75], at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "The same swing hits two golf balls. The smooth one drops into the pond. The dimpled one flies on to the green.", at: "bl", room: [0, 0, 1, 1], set: { dark: 0, wet: 0 }, frame: [-22300, -8900, 27600, 17250], tall: [-11900, -9300, 16600, 18600] },
    { say: "Follow a smooth ball through the air. The air slides over it and lets go at the widest part. It leaves a wide, churning wake, and that pulls the ball back.", at: "r", flood: "coal", set: { dent: 0, veil: 1 }, frame: [-10.6, -10.5, 16, 10.4], tall: [-7.6, -12.6, 12, 15] },
    { say: "The air touching the ball is slowed down by it. Past the top this slow air, in red, runs out of push. It stops, and lifts off.", at: "br", room: [0, 0, 1, 1], flood: "coal", set: { dent: 0, cut: 1, skin: 1 }, frame: [-1.5, -7.96, 2.35, 1.55], tall: [-1, -8.2, 1.45, 1.8] },
    { say: "Now press dimples into the ball. The slow air tumbles over them, and the tumbling brings fast air down to the skin. With that extra push, the air holds on.", at: "br", room: [0, 0, 1, 1], flood: "coal", set: { cut: 1, skin: 1 } },
    { say: "The air holds on longer, and the wake shrinks.", size: "l", at: "r", flood: "coal", set: { cut: 1, veil: 1, was: 1 }, frame: [-8.6, -9.5, 13.2, 8.4], tall: [-6.2, -12, 9.4, 13.4] },
    { say: "A narrow wake pulls back half as hard. The red arrows show the pull on each ball at 250 kilometers an hour. The dimpled one keeps its speed, and flies farther.", at: "r", flood: "coal", set: { pair: 1, drag: 1 }, frame: [-11, -21.4, 17, 21.4], tall: [-9, -25.4, 13.6, 26] },
  ],
  play: { say: "Drag the lower ball to change the speed of both. Find the speed where the dimples start to help, and the one where the smooth ball wins.", at: "bl", flood: "coal", set: { pair: 1, cut: 0, drag: 1, far: 1, v: 100 }, frame: [-13.5, -21.9, 25, 21.5], tall: [-10.2, -25.6, 17, 26.4] },
  handles: [{ key: "v", min: 5, max: 150, label: "Speed, in meters a second", from: 7, at: (s) => [(s.v - HIT) / PACE, HERO[1]], drag: (p) => p[0] * PACE + HIT, value: (s) => `${Math.round((s.v * 3.6) / 5) * 5} kilometers an hour. The air pulls with ${drag("smooth", s.v).toFixed(1)} newtons on the smooth ball and ${drag("dented", s.v).toFixed(1)} on the dimpled one` }],
  draw(g, s, env) {
    const { look, px, t } = env, slip = SPLASH * (1 - dive(s.wet)), w = space(g, { ...VIEW, at: [slip - LAND[0], HERO[1] + LAND[2] * Math.cos(rad(30))] }), x = (s.v - HIT) / PACE - SPLASH * dive(s.wet), lost = Math.max(R, 9 * px); // lost: from far away the balls are drawn too big, or you would not see them
    if (s.dark < 0.02 || px > 0.035) {
      const inv = course(g, look, w, px), here = [HERO[0] + slip, HERO[1]]; flights(g, look, w.p, s.hit, px, lost);
      const near = clamp((0.5 - px) / 0.3); if (near > 0 && s.wet < 0.5) { g.ellipse([here[0] + 1.1, here[1] + 1.7], 2.6, 1.1, { fill: look.shadow, alpha: 0.45 * near }); ball(g, look, { at: here, r: lost, kind: "golf" }); if (px < 0.4) blades(g, look, w, inv, { size: 1.35, gap: 0.34, only: ([u, v]) => v < -0.95 && v > -3.4 && Math.abs(u - LAND[0]) < 7, most: 900 }); }
    }
    if (s.dark <= 0) return;
    const inside = 1 - clamp((px - 0.035) / 0.45) ** 0.7, near = clamp((0.17 - px) / 0.1), dented = s.wet < 0.999 ? 0 : s.dent, mixd = (f) => lerp(f("smooth", s.v), f("dented", s.v), dented);
    g.flood(look.coal, { alpha: smooth(part(s.dark, 0, 0.3)) * inside });
    for (const [c0, hero] of [[[0, (env.tall ? OTHER.tall : OTHER.wide) - 11 * (1 - s.pair)], 0], [HERO, 1]]) {
      if (!hero && s.pair < 0.005) continue; const c = [c0[0] + x, c0[1]], dent = hero ? dented : 0, skin = hero ? s.skin : 0, cut = hero ? part(s.cut, 0, 0.5) : 0, hold = hero ? mixd(cling) : cling("smooth", s.v), N = hero ? mixd(drag) : drag("smooth", s.v), show = (1 - clamp(skin * 1.4)) * near;
      if (near > 0.01) stream(g, look, { at: c, r: R, t: t * 0.75, grip: hold, alpha: show, churn: near * (1 - 0.45 * skin), was: hero ? s.was * dent : 0 });
      if (s.drag > 0.01) push(g, look, [c[0] - R * 1.02, c[1]], [-2 * N * s.drag, 0], { thick: 0.62 * clamp((2 * N * s.drag) / 1.8) ** 0.6 });
      if (cut < 1) ball(g, look, { at: c, r: lost, kind: dent > 0.5 ? "golf" : "smooth" });
      if (cut > 0) opened(g, look, c, dent, cut, skin);
      if (skin > 0.01) layer(g, look, c, dent, hold, t, skin);
    }
    if (s.veil > 0.01 && !env.tall) veil(g, env.view, look.coal, s.veil * near, 0.05 * s.was);
    if (s.far > 0.01) { const q = [x, ((env.tall ? OTHER.tall : OTHER.wide) + HERO[1]) / 2]; g.ellipse(q, 3.2, 1.1, { fill: g.radial(q, 3.2, [[0, look.coal], [0.7, look.coal], [1, alpha(look.coal, 0)]]), alpha: s.far }); g.label(`${Math.round((s.v * 3.6) / 5) * 5} km/h`, [q[0], q[1] + 0.25], { size: 22, bold: true, alpha: s.far }); }
  },
  notes: {
    answer: "The dimples stir the thin layer of slow air next to the ball. The stirring brings fast air down to the skin, so the air holds on farther around the back before it lets go. The wake behind the ball is then narrower, and the drag is about half as big. That keeps the ball fast, so it flies much farther.",
    meet: [["Old golf balls", "The first rubbery balls, in the 1840s, were smooth. Golfers found that scuffed and nicked ones flew better, and began to mark new balls with a hammer."], ["Airplane wings", "Many wings carry a row of small fins on top. They stir fast air down to the skin, so that the air holds on when the plane flies slowly."], ["Racing cyclists", "Rough patches of cloth on the sleeves of a racing suit trip the air around the arms in the same way."], ["In your hand", "Most golf balls have between 300 and 500 dimples. Each is only about a quarter of a millimeter deep, so the close-up here draws them deeper."]],
    number: ["Half", "About how much of the drag is left once a ball has dimples, at the speed of a long drive."],
    wrong: ["The smoother a ball is, the farther it flies.", "At the speed of a golf shot, a smooth ball leaves a wide wake that holds it back. A smooth ball only does better at speeds above about 430 kilometers an hour, faster than any golfer has hit one."],
    about: { name: "Golf ball", wiki: "https://en.wikipedia.org/wiki/Golf_ball" }, see: ["sports/magnus-effect", "flight/airfoil", "sports/knuckleball", "motion/free-fall"],
  },
};

/** The air thins out before it reaches the words beside it. */
function veil(g, [x0, y0, x1, y1], color, a, more) { const w = x1 - x0, l = x0 + w * (0.55 - more), r = x0 + w * (0.655 - more); g.rect(l, y0 - 1, x1 - l + 1, y1 - y0 + 2, { fill: g.linear([l, 0], [r, 0], [[0, alpha(color, 0)], [1, color]]), alpha: a }); }
/** The ball cut in half: a thin hard cover around a rubber core. The knife travels from left to right. */
function opened(g, look, c, dent, k, near) {
  const edge = (h) => range(720, (i) => { const a = i / 2, r = h ? R - h : rim(a, dent); return [c[0] + r * Math.cos(rad(a)), c[1] - r * Math.sin(rad(a))]; }), at = c[0] - R * 1.2 + R * 2.4 * k, out = edge(0), core = edge(0.17), rubber = mix(mix(look.ash, look.clay, 0.55), look.coal, 0.66), go = () => {
    g.poly(out, { fill: shade(look.chalk, 0.1) }).poly(core, { fill: g.linear([c[0] - 1.3, c[1] - 1.9], [c[0] + 1.3, c[1] + 0.7], [[0, shade(rubber, 0.14)], [lerp(0.4, 0.17, near), rubber], [lerp(0.75, 0.42, near), mix(rubber, look.coal, lerp(0.3, 0.84, near))], [1, mix(rubber, look.coal, lerp(0.45, 0.92, near))]]), stroke: look.edge, width: 1.1 });
    g.line(range(34, (i) => { const q = hash(i, 1) * TAU, r = 1.7 * Math.sqrt(hash(i, 2)); return [[c[0] + r * Math.cos(q), c[1] + r * Math.sin(q)], [c[0] + r * Math.cos(q) + 0.012, c[1] + r * Math.sin(q) + 0.01]]; }), { stroke: shade(rubber, 0.16), thick: 0.03, cap: "round", alpha: 0.8 });
    g.poly(out, { stroke: look.edge, width: 1.6 });
  };
  if (k >= 1) go(); else { g.with({ clip: [[c[0] - 9, c[1] - 9], [at + 0.6, c[1] - 9], [at - 0.6, c[1] + 9], [c[0] - 9, c[1] + 9]] }, go); }
}
const smoothed = (dent) => 1 - dent;
/** The last millimeters of air, moving from the front of the ball over its top. Each streak is as long as that air is fast, and the slowest is red. */
function layer(g, look, c, dent, hold, t, a) {
  const D = lerp(0.17, 0.24, dent), rows = [0.03, 0.066, 0.11, 0.165, 0.235, 0.325, 0.44, 0.58, 0.75, 0.95], lift = (q) => (q > hold ? R * (1 / Math.cos(rad(Math.min(70, q - hold))) - 1) * 0.95 : 0);
  const fast = (h) => { const u = clamp(h / D); return lerp(Math.sin((u * Math.PI) / 2), u ** (1 / 4), dent); }, sets = new Map();
  rows.forEach((h, j) => { const u = fast(h), gap = lerp(4.6, 7.4, u), n = Math.ceil(112 / gap); for (let i = 0; i < n; i++) {
    const q0 = 34 + mod(i * gap + hash(j * 13 + 2, 7) * gap + t * 11 * u, n * gap), tired = 1 - 0.85 * smoothed(dent) * (1 - u) * phase(q0, hold - 34, hold), L = Math.max(0.9, 5.4 * u * tired), ends = clamp((q0 - 34) / 5) * clamp((34 + n * gap - q0) / 6), k = Math.round(clamp(1 - u * tired) * 1.7 * 5) / 5, key = `${Math.min(1, k)}|${Math.round(ends * 4) / 4}`;
    const wave = 0.028 * dent * Math.exp(-h / 0.3); if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(range(7, (m) => { const q = q0 + (L * m) / 6; return close(c, q, h + lift(q) + wave * Math.sin(q * 0.9 + j * 2 - t * 3)); }));
  } });
  for (const [key, list] of sets) { const [k, e] = key.split("|").map(Number); g.line(list, { stroke: mix(look.air, look.clay, k), thick: 0.021, cap: "round", alpha: a * e }); }
  const swirl = (p, r, spin, color, al = 1) => g.line(range(70, (i) => { const f = i / 69, b = f * 9 + spin; return [p[0] + r * f * Math.cos(b), p[1] - r * f * Math.sin(b)]; }), { stroke: color, thick: 0.018, cap: "round", alpha: a * al });
  if (dent > 0.02) for (let i = 2; i < 13; i++) swirl(close(c, (i * 360) / DENTS, 0.012), 0.062 * dent, t * 3 + i, mix(look.air, look.clay, 0.3));
  if (dent < 0.98) for (const [q, r] of [[103, 0.07], [113, 0.13], [125, 0.24], [140, 0.4]]) swirl(close(c, q, lift(q) * 0.5), r * smoothed(dent), t * 1.6 + q, look.clay, 0.9);
}

// ---- The hole: tee, pond and green, seen from the side and a little above
const blob = (cx, cy, rx, ry, seed, n = 9) => through(range(n, (i) => { const a = (i / n) * TAU, k = 0.84 + 0.3 * hash(i, seed); return [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]; }), 10, true);
const FAIRWAY = through([[-500, -900], [3000, -1700], [7000, -2300], [11500, -3000], [16500, -3100], [20500, -2700], [23000, -900], [22800, 1700], [20000, 2900], [15500, 2500], [11000, 2900], [6500, 2300], [2500, 1300], [-500, 900]], 10, true);
const POND = blob(13500, -300, 1750, 2700, 5), GREEN = blob(HOLE[0] - 100, 100, 1750, 1750, 8), SAND = [blob(17700, -2300, 700, 620, 11, 7), blob(18300, 2400, 900, 560, 12, 7), blob(9000, 2500, 620, 520, 14, 7)];
const TREES = range(215, (i) => [hash(i, 21) * 38500 - 3000, (i % 3 ? 1 : -1) * (hash(i, 21) > 0.732 ? 900 : 4300) + (i % 3 ? 1 : -1) * hash(i, 22) ** 1.3 * 15000, 430 + 380 * hash(i, 23), i]).filter((p) => (Math.abs(p[0] - 13500) > 2300 || p[1] > 0 || p[1] < -7500) && (p[0] > 13500 || p[1] > -9800)).sort((a, b) => b[1] - a[1]);
function course(g, look, w, px) {
  const flat = (pts) => pts.map((p) => w.p([p[0], p[1], 0])), wide = clamp((px - 0.05) / 0.17);
  const inv = mown(g, look, w, { wide: 1400, alpha: 0 }); if (px < 0.4) blades(g, look, w, inv, { size: 2.6, gap: 0.55, only: ([, v]) => v < 6 && v > 0.2, most: 1500, alpha: 1 - 0.75 * wide });
  if (wide <= 0) return inv;
  g.with({ alpha: wide }, () => {
    g.with({ clip: flat(FAIRWAY) }, () => { g.poly(flat(FAIRWAY), { fill: shade(look.turf, 0.03) }); mown(g, { ...look, turf: shade(look.turf, 0.17) }, w, { wide: 900 }); });
    g.poly(flat(GREEN), { fill: shade(look.turf, 0.42), stroke: shade(look.turf, 0.1), width: 1 }); if (px < 2.6) g.with({ clip: flat(GREEN) }, () => mown(g, { ...look, turf: shade(look.turf, 0.3) }, w, { wide: 56, alpha: clamp((2.6 - px) / 1.6) })); // a greens mower cuts 56 cm at a time
    for (const q of SAND) g.poly(flat(q).map((p) => [p[0], p[1] - 60]), { fill: shade(look.ash, -0.42) }).with({ clip: flat(q).map((p) => [p[0], p[1] - 60]) }, () => g.poly(flat(q).map((p) => [p[0] + 30, p[1] + 60]), { fill: mix(look.ash, look.chalk, 0.4) }));
    const pool = flat(POND), wet = mix(look.air, look.ground, 0.32); g.poly(pool, { fill: shade(look.ground, -0.42) }).with({ clip: pool }, () => { g.poly(pool.map((p) => [p[0] + 40, p[1] + 130]), { fill: wet }); g.line(range(16, (i) => { const x = 12000 + hash(i, 31) * 2700, y = w.p([0, -2300 + hash(i, 32) * 4200, 0])[1], l = 200 + 420 * hash(i, 33); return [[x, y], [x + l, y]]; }), { stroke: look.chalk, width: 1.3, alpha: 0.5, cap: "round" }); });
    g.poly(flat([[-450, -330], [450, -330], [450, 330], [-450, 330]]), { fill: shade(look.turf, 0.42) });
    for (const [x, y, r, i] of TREES) { const q = w.p([x, y, 0]), c = [q[0], q[1] - r * 1.35], leaf = mix(look.turf, look.coal, 0.25 + 0.45 * hash(i, 25)); g.ellipse([q[0] + r * 0.8, q[1] + r * 0.05], r * 1.15, r * 0.42, { fill: look.shadow, alpha: 0.35 }).line([q, c], { stroke: shade(look.ash, -0.55), thick: r * 0.2 }).circle(c, r, { fill: leaf, stroke: look.edge, width: 1 }).ellipse([c[0] - r * 0.26, c[1] - r * 0.3], r * 0.55, r * 0.45, { fill: shade(leaf, 0.16) }); }
    // The cup and its flag at their real size up close, half a meter from the ball, and as big as a map would draw them from far away
    const at = [LAND[0] + Math.max(46, 29 * px), Math.max(24, 18 * px)], f = w.p([...at, 0]), h = Math.max(213, 105 * px), cup = Math.max(5.4, 7.7 * px), fw = Math.max(50, 57 * px), fh = Math.max(36, 36 * px), pole = Math.max(1.6, 2.4 * px);
    g.line([f, w.p([at[0] + SUN[0] * h, at[1] + SUN[1] * h, 0])], { stroke: look.shadow, thick: pole * 1.4, alpha: 0.3 }).ellipse(f, cup, cup * 0.5, { fill: look.shadow });
    g.line([f, [f[0], f[1] - h]], { stroke: look.chalk, thick: pole, cap: "butt" }).poly([[f[0], f[1] - h], [f[0] + fw, f[1] - h + fh / 2], [f[0], f[1] - h + fh]], { fill: look.clay, stroke: look.edge, width: 1 });
  });
  return inv;
}
/** Both shots. The dented ball has already landed when the page opens. The smooth one falls while the page backs away, and its rings spread over the pond. */
function flights(g, look, P, k, px, r) {
  const a = clamp((px - 0.035) / 0.15); if (a <= 0) return;
  for (const [f, color, u] of [[SHORT, look.air, SHORT.T * part(k, 0.35, 0.97)], [FAR, look.chalk, FAR.T]]) {
    const near = f === FAR, e = f.at(u), q = P(e), low = P([e[0], e[1], 0]), done = near ? part(k, 0.8, 1) : part(k, 0.95, 1); if (u <= 0) continue;
    if (near) g.ellipse(low, r * 0.9, r * 0.3, { fill: look.shadow, alpha: 0.4 * a });
    if (!near && done > 0) g.with({ clip: POND.map((p) => P([...p, 0])) }, () => { for (let i = 0; i < 15; i++) { const z = 9 * 1.4 ** i * done, wide = z / px; if (wide > 14 && wide < 900) g.ellipse(low, z, z * 0.5, { stroke: look.chalk, width: 2.4, alpha: clamp((wide - 14) / 12) * clamp((900 - wide) / 500) * 0.62 }).ellipse([low[0], low[1] + 2.6 * px], z, z * 0.5, { stroke: look.ground, width: 2, alpha: clamp((wide - 60) / 60) * clamp((900 - wide) / 500) * 0.35 }); } });
    trail(g, look, P, f, { to: u, every: 0.2, thick: 3 * px, color, alpha: a, thread: 0.55 }); ball(g, look, { at: q, r, kind: near ? "golf" : "smooth", alpha: near ? a : 1 });
    if (done > 0) g.label(`${Math.round(e[0] / 500) * 5} m`, [q[0], q[1] + r * 2 + 16 * px], { size: 18, bold: true, alpha: a * done * clamp((px - 4) / 6), halo: true });
  }
}
