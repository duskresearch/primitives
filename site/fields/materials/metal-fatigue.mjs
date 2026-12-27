// A paper clip, unfolded and bent back and forth. The camera stays on the outside of the bend while the hands go to and fro.
// How many bends it lasts comes from the strain at the outside of the bend (Coffin and Manson, 1953-54).
import { TAU, add, clamp, hash, lerp, phase, range, smooth, spread, upto } from "../../engine/math.mjs";
import { mix, ramp, shade } from "../../engine/color.mjs";
import { ball, crackPath, creep, creepTip, hand, pullLines, rows } from "./parts.mjs";

// ---- The wire: T thick, all of its bend taken up over a length of three thicknesses, its crown always at [0, 0]
const T = 40, H = T / 2, LEN = 3 * T, rad = (d) => (d * Math.PI) / 180;
const strain = (deg) => (T * rad(deg)) / (2 * LEN);                    // stretch of the outside, bent this far each way
const life = (deg) => Math.max(1, Math.round(0.5 * strain(deg) ** (-1 / 0.6))); // bends to and fro until it breaks: strain = 1.0 (2N)^-0.6
const A0 = 0.04, AC = 0.7, deep = (k) => A0 * (AC / A0) ** clamp(k);    // depth of the crack as a share of T, after a share k of its life. Each step is a little longer than the last

/** Where a point of the wire goes: u along it, v across it, 1 at the top and -1 at the bottom. */
const bent = (th) => { const k = rad(th) / LEN; return (u, v = 0) => { const c = clamp(u, -LEN / 2, LEN / 2), f = k * c, e = u - c, x = Math.abs(k) < 1e-5 ? c : Math.sin(f) / k, y = Math.abs(k) < 1e-5 ? 0 : (1 - Math.cos(f)) / k; return [x + e * Math.cos(f) + Math.sin(f) * v * H, y + e * Math.sin(f) - Math.cos(f) * v * H]; }; };
const slope = (th, u) => (rad(th) / LEN) * clamp(u, -LEN / 2, LEN / 2);

// polished steel: a bright sky, a dark horizon, a little light from below
const SHINE = [[-1, 0.06], [-0.72, 0.24], [-0.4, 0.42], [-0.12, 0.2], [0.06, 0.1], [0.26, 0.42], [0.5, 0.66], [0.72, 1], [0.86, 0.72], [1, 0.52]];
const shine = (k) => { const i = Math.max(1, SHINE.findIndex((q) => q[0] >= k)), a = SHINE[i - 1], b = SHINE[i]; return lerp(a[1], b[1], clamp((k - a[0]) / (b[0] - a[0]))); };
const FINE = range(33, (i) => Math.sin((i / 32 - 0.5) * Math.PI)), ACROSS = [16, 44].map((k) => range(k + 1, (i) => Math.sin((i / k - 0.5) * Math.PI)));
function steel(g, look, at, th, stations, edge) { // the wire between the stations us, one smooth sheen that follows the bend. edge: (v) => how far its end is torn back
  const us = Math.abs(th) < 0.2 ? [stations[0], stations.at(-1)] : stations, VS = ACROSS[T / g.px > 150 ? 1 : 0], tones = [shade(look.steel, -0.8), shade(look.steel, -0.42), look.steel, shade(look.steel, 0.5), look.spark];
  const R = VS.map((v) => us.map((x, k) => at(x + (edge && k === (edge.last ? us.length - 1 : 0) ? edge.f(v) : 0), v)));
  for (let k = 1; k < us.length; k++) { const u = (us[k] + us[k - 1]) / 2, f = slope(th, u), paint = g.linear(at(u, -1), at(u, 1), FINE.map((v) => { const n = [Math.sin(f) * v, -Math.cos(f) * v, Math.sqrt(1 - v * v)]; return [(v + 1) / 2, ramp(tones, shine(clamp(n[0] * -0.36 + n[1] * -0.93 + n[2] * 0.06, -1, 1)))]; }));
    g.poly([...R.map((r) => r[k - 1]), ...R.map((r) => r[k]).reverse()], { fill: paint, stroke: paint, width: 0.8 }); }
  g.poly([...R[0], ...R.map((r) => r.at(-1)), ...[...R.at(-1)].reverse(), ...R.map((r) => r[0]).reverse()], { stroke: look.edge, width: 1.7, join: "round" });
}
const TURN = (side, r, back) => { const u = side * 640; return [...range(15, (i) => { const a = (i / 14) * Math.PI; return [u + side * r * Math.sin(a), -(r - r * Math.cos(a))]; }), [u - side * back, -2 * r]]; }; // the round end of the clip, and the wire coming back below it
const RACK = [0, -4, 3, -6, 2, 5, -3, 6, -2, 4, -5, 1, 3, -4, 2, 0, 0], torn = (v) => RACK[Math.round(((Math.asin(clamp(v, -1, 1)) / Math.PI) + 0.5) * 16)] * 0.42;
const LASTS = (s) => clamp(life(s.size) / 3, 3.4, 13);                            // seconds to bend it to the end, at most three bends a second
const CRACK = crackPath([0, 0], [0, T], { seed: 6, rough: 2.6, step: 2.6 });
const R = 0.45, ATOMS = rows({ at: [-34.5 * R * Math.sqrt(3), R], n: 36, m: 70, r: R, standing: true }), TIP = [0, 0];

const FACE = (g, look, k, w, n = 9) => { // the broken end, seen a little from the side: w is how far it has turned to us, 0 to 1
  if (w < 0.004) return; const S = 100; g.with({ scale: [(H * w) / S, H / S] }, () => {
    const disc = range(150, (i) => { const a = (i / 150) * TAU, q = S * (1 + 0.0012 * Math.sin(a * 23) + 0.0012 * spread(i, 4)); return [q * Math.cos(a), q * Math.sin(a)]; }), front = (d) => { const a = d * 2 * S, r = a * (1 + 1.1 * d) + 3; return { c: [0, -S + a - r], r }; }, fresh = mix(look.steel, look.spark, 0.7);
    g.poly(disc, { fill: shade(look.steel, -0.38) });
    g.with({ clip: disc }, () => {
      for (let i = 0; i < 420; i++) { const x = spread(i, 1) * S, y = lerp(0.1, 1, hash(i, 2)) * S, q = 3 + 6 * hash(i, 3), a = hash(i, 5) * 3; g.poly(range(5, (j) => { const b = a + (j / 5) * TAU, m = q * (0.6 + 0.6 * hash(i * 5 + j, 6)); return [x + m * Math.cos(b), y + m * Math.sin(b)]; }), { fill: shade(look.steel, [-0.55, -0.3, -0.1, 0.25, 0.55][i % 5]) }); }
      const L = front(AC); g.circle(L.c, L.r, { fill: g.linear([-S, -S], [S * 0.7, S * 0.5], [[0, shade(fresh, 0.3)], [0.5, fresh], [1, shade(fresh, -0.26)]]), stroke: look.edge, width: 1.4 });
      for (let i = 0; i < 26; i++) { const a = (0.12 + 0.76 * hash(i, 11)) * Math.PI, q = 30 + 100 * hash(i, 12); g.line([[q * Math.cos(a), -S + q * Math.sin(a)], [(q + 22) * Math.cos(a), -S + (q + 22) * Math.sin(a)]], { stroke: shade(fresh, -0.3), width: 0.7, alpha: 0.45 }); }
      for (let j = 0; j < n; j++) { const q = front(deep(j / n)); g.arc([q.c[0], q.c[1]], q.r, 0, TAU, { stroke: shade(look.steel, -0.55), width: 2 }).arc([q.c[0], q.c[1] + 1.6], q.r, 0, TAU, { stroke: look.spark, width: 1.4 }); }
    });
    g.poly(disc, { stroke: look.edge, width: 1.7 }).line(range(20, (i) => { const a = Math.PI * (1.02 + (i / 19) * 0.55); return [S * 0.985 * Math.cos(a), S * 0.985 * Math.sin(a)]; }), { stroke: look.spark, width: 1.6, alpha: 0.9 });
  });
};

const story = { size: 60 }, UP = (s, env) => { const t = env?.since?.bend ?? Infinity, th = s.size * (t < LASTS(s) ? Math.cos(TAU * life(s.size) * (t / LASTS(s))) : 1), m = bent(th), k = rad(th) / 2, [x, y] = m(330, 0); return [x * Math.cos(k) - y * Math.sin(k), x * Math.sin(k) + y * Math.cos(k)]; };
export default {
  ask: "Why does bending a paper clip back and forth break it?",
  opening: { size: 60, n: 0, crack: 0, slips: 0, atoms: 0, lines: 0, snap: 0, turn: 0, fresh: 0 },
  frame: [-1010, -520, 2020, 1300], tall: [-560, -620, 1120, 1500],
  title: { set: { size: 76, crack: 0.88 }, room: [0, 0, 1, 1], tallRoom: [0, 0.16, 1, 1], frame: [-190, -86, 290, 181], tall: [-62, -74, 112, 176], at: "tl" },
  beats: [
    { say: "Two hands bend a paper clip, and it stays bent. Nothing has broken yet.", set: { ...story }, frame: [-880, -470, 1760, 1100], tall: [-560, -620, 1120, 1500], at: "tl" },
    { say: "Go in to the outside of the bend, where the wire is stretched the most. Rows of atoms slip there. (They are drawn millions of times too big.)", set: { ...story, slips: 1, atoms: 1 }, frame: [-11, -24.5, 22, 14.4], tall: [-6.6, -24.4, 13.2, 17], at: "bl" },
    { say: "Bend the wire back, and the rows don't all return the way they came. A tiny notch is left in the skin.", set: { ...story, n: 0.5, slips: 5, atoms: 1 }, frame: [-13, -24, 26, 16], tall: [-7.4, -24, 14.8, 18], at: "br" },
    { say: "The next bend stretches it again. The pull has to go around the notch and crowds together at the bottom of it, so the notch becomes a crack.", set: { ...story, n: 4, crack: 0.62, lines: 1 }, frame: [-92, -38, 122, 84], tall: [-40, -52, 80, 104], at: "l" },
    { say: "Bend it the other way and the crack shuts, but it doesn't heal. The next bend starts where this one left off.", set: { ...story, n: 6.5, crack: 0.84 }, frame: [-150, -112, 300, 176], tall: [-82, -130, 164, 200], tallRoom: [0, 0.1, 1, 1], room: [0, 0, 1, 1], at: "tc" },
    { say: "Then one more bend is too many.", size: "l", set: { ...story, n: 9, crack: 1, snap: 1 }, frame: [-640, -400, 1280, 760], tall: [-420, -470, 840, 1000], at: "tc" },
    { say: "Under a microscope, the broken end has kept a thin line for each bend that moved the crack. The rough patch is the last of the metal, torn all at once.", set: { ...story, n: 9, crack: 1, snap: 1, turn: 1 }, frame: [-74, -23, 84, 45], tall: [-46.5, -24, 41, 52], at: "br" },
    { say: "No single bend was hard enough to break the wire. Each one moved the crack on by a step, until too little metal was left to hold.", set: { ...story, n: 9, crack: 1, snap: 1, turn: 1 }, frame: [-40, -21.5, 40, 31], tall: [-38, -21.6, 24, 34], tallRoom: [0, 0, 1, 0.86], at: "r" },
  ],
  play: { say: "Choose how far to bend the wire, then bend it until it breaks. Make it last more than 30 bends.", set: { fresh: 1 }, frame: [-900, -560, 1560, 1120], tall: [-520, -640, 1000, 1330], at: "tl", buttons: "left" },
  handles: [{ key: "size", min: 24, max: 90, label: "How far the wire is bent each way, in degrees", value: (s) => `Bent ${Math.round(s.size)} degrees each way, the wire lasts about ${life(s.size)} bends`, from: 9, at: UP }],
  buttons: [{ name: "bend", label: "Bend it until it breaks", from: 9, lasts: 14, says: (s) => `The wire breaks at bend ${life(s.size)}` }],
  draw(g, s, env) {
    const { look, view, px } = env, wide = view[2] - view[0], since = env.since?.bend ?? Infinity, going = env.hands && since < 1e5, N = life(s.size), ends = LASTS(s), run = clamp(since / ends);
    if (s.fresh < 0.62) g.with({ at: [-1.1 * wide * phase(s.fresh, 0.12, 0.62), 0] }, () => clip(s));                                     // the broken wire leaves,
    if (s.fresh > 0.2) g.with({ at: [0, 1.15 * (view[3] - view[1]) * (1 - phase(s.fresh, 0.2, 0.72))] }, () => clip(going ? { ...s, n: N * run, crack: run, snap: smooth((since - ends) / 0.7), turn: 0, hold: 1 } : { ...s, n: 0, crack: 0, snap: 0, turn: 0, hold: 1 })); // and a whole one comes in. One hand holds it still
    if (going) g.label(since > ends + 0.05 ? `It broke at bend ${N}` : `${Math.max(1, Math.ceil(N * run))}`, [-150, -210], { size: since > ends + 0.05 ? 26 : 40, serif: true });

    function clip(q) {
      const snap = q.hold ? q.snap : phase(q.snap, 0.82, 1), th = q.size * Math.cos(TAU * q.n) * lerp(1, 0.8, snap), at = bent(th), a = q.crack > 0 ? deep(q.crack) * phase(q.crack, 0, 0.12) : 0, w = q.turn, psi = rad(62 * smooth(w)), f = rad(th) / 2;
      g.with({ at: [0, 0], rot: q.hold ? f : 0 }, () => {
        if (snap <= 0) { const arc = range(T / px > 150 ? 45 : 23, (i) => (i / (T / px > 150 ? 44 : 22) - 0.5) * LEN); steel(g, look, at, th, [-640, ...arc, 640]); marks(at, 0); mouth(a, at, th, q.lines); loops(at, 0); skin(at, q); hands(at, th, 0); return; }
        for (const side of [1, -1]) { // two pieces. The left one turns its broken end to us
          const hinge = side < 0 ? w : 0, x = side * 46 * snap * Math.cos(f), y = 9 * snap, t = lerp(th, 0, smooth(hinge)), m = bent(t); if (side > 0 && w >= 0.94) continue;
          g.with({ at: [lerp(x, -26, hinge) + (side > 0 ? 1700 * w : 0), lerp(y, 0, hinge)], rot: lerp(side * f * 0.35 * snap, 0, hinge) }, () => {
            g.with({ at: [0, 0], scale: [side < 0 ? Math.cos(psi) : 1, 1] }, () => { steel(g, look, m, t, (side < 0 ? [-640, ...range(13, (i) => (i / 12 - 1) * LEN / 2)] : [...range(13, (i) => (i / 12) * LEN / 2), 640]), { last: side < 0, f: (v) => side * Math.abs(torn(v)) * 0.6 * (1 - hinge) }); marks(m, side); loops(m, side); if (w < 0.4) hands(m, t, side); });
            if (side < 0) FACE(g, look, a, Math.sin(psi)); });
        }
      });
    }
    function near(q) { return clamp(q.atoms * 1.6) * (1 - phase(wide, 40, 60)); }
    function loops(m, only) { if (wide > 420) for (const side of [-1, 1]) if (!only || only === side) { // the rounded ends of the clip, and the wire coming back below
      const pts = TURN(side, side < 0 ? 150 : 96, side < 0 ? 900 : 560).map(([u, y]) => m(u, y / H)), pen = { join: "round", cap: "butt" }, n = pts.length, end = add(pts[n - 1], [pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1]], 0.004);
      g.line([...pts, end], { stroke: look.edge, thick: T + 3.4 * px, ...pen }).line(pts, { stroke: shade(look.steel, -0.36), thick: T, ...pen }).line(pts.map((p) => add(p, [-3.6, -4])), { stroke: look.steel, thick: T * 0.66, ...pen }).line(pts.map((p) => add(p, [-7, -8.4])), { stroke: shade(look.steel, 0.6), thick: T * 0.2, ...pen }); } }
    function hands(m, t, only) { if (wide > 330) for (const side of [-1, 1]) if (!only || only === side) hand(g, look, { at: m(side * 452, 0), rot: slope(t, side * 400), scale: 5.4, flip: side < 0, sleeve: 500 }); }
    function marks(m, only) { if (wide < 700) for (const side of [-1, 1]) if (!only || only === side) g.line(range(26, (i) => { const v = Math.sin(1.45 * spread(i, 3)), u0 = 60 * hash(i, 4) ** 2, l = 60 + 420 * hash(i, 5); return range(12, (j) => m(side * (u0 + (j / 11) * l), v)); }), { stroke: shade(look.steel, -0.55), width: 0.7, alpha: 0.2 }); } // from the die it was drawn through
    function mouth(a, at, th, lines) { // the crack, open when the outside is stretched and shut when it is squeezed
      if (a <= 0) return; const d = a * T, half = 0.32 * d * Math.max(0, rad(th)), path = upto(CRACK, a), flat = ([x, y]) => at(x, 1 - y / H);
      if (lines > 0) for (const [i, l] of pullLines({ at: [0, 0], half: d, r: 0.4, reach: 190, gap: 3.7, n: 6, fine: 36 }).entries()) { const k = phase(lines, i * 0.08, 0.6 + i * 0.08), pts = l.map(flat), m = Math.ceil(pts.length / 2); if (k > 0) g.line([upto(pts.slice(0, m), k), upto(pts.slice(m - 1).reverse(), k)], { stroke: look.pull, thick: 0.85, alpha: 0.95 }); }
      const lip = (side) => path.map(([x, y], i) => flat([x + side * (Math.min(0.12, d * 0.025) + half * clamp(1 - y / d) ** 0.72 * (1 + 0.12 * spread(i, side + 4))), y])), L = lip(-1), E = lip(1), cream = look.spark;
      if (half > 0.2) g.poly([...L, ...[...E].reverse()], { fill: g.linear(L[0], E[0], [[0, shade(cream, 0.1)], [0.45, cream], [1, mix(cream, look.steel, 0.55)]]) }).poly([L[0], E[0], flat([0, d * 0.16])], { fill: look.ground }).line([L[0], flat([0, d * 0.16]), E[0]], { stroke: look.edge, width: 1.2 });
      g.line(path.map(flat), { stroke: cream, thick: Math.min(0.5, d * 0.07), alpha: clamp(1 - half) }).line([L, E], { stroke: look.edge, width: 1.7, join: "round" }); if (half > 1) g.glow(flat(path.at(-1)), 9, cream, 0.55);
    }
    function skin(at, q) { // the rows just under the surface. They come into sight as we get close
      const see = near(q); if (see < 0.01) return;
      const k = q.slips, dark = shade(look.steel, -0.62), slid = (p) => (k > 0 ? creep(p, { tip: TIP, r: R, n: k, last: 6 }) : { p, slid: 0 }), put = ([x, y]) => at(x, 1 - y / H), xs = range(61, (i) => lerp(-26, 26, i / 60));
      g.with({ alpha: see }, () => {
        g.poly([...xs.map((x) => put([x, -9])), ...[...xs].reverse().map((x) => put([x, 6]))], { fill: look.ground }).poly([...xs.map((x) => put(slid([x, 1.7 * R]).p)), put([26, 32]), put([-26, 32])], { fill: dark });
        if (k > 0) { const e = creepTip({ tip: TIP, r: R, n: k }), W = 3 * R * clamp(k / 4), y = Math.max(slid([-W - R, R]).p[1], slid([W + R, R]).p[1]) - 0.6 * R; if (e[1] + 0.2 > y) g.poly([[-W * 1.5, y - 0.5], [W * 1.5, y - 0.5], [W, e[1] + 0.25], [-W, e[1] + 0.25]].map(put), { fill: look.ground }).glow(put([0, e[1] + 0.1]), 1.5, look.spark, 0.9 * phase(k, 1.5, 4.5)); }
        const now = ATOMS.map((m) => { const c = slid(m.p); return { p: put(c.p), slid: c.slid }; }).filter((m) => m.p[0] > view[0] - 1 && m.p[0] < view[2] + 1 && m.p[1] < view[3] + 1);
        for (const m of now) g.circle(m.p, R * 1.2, { fill: dark }); for (const m of now) ball(g, look, m.p, R, look.steel, { lit: m.slid });
      });
    }
  },
  notes: {
    answer: "Each bend makes rows of atoms slip at the outside of the bend, and they never slip back quite the same way. That leaves a notch. The pull crowds at the bottom of it, so every later bend opens it a little farther, until too little metal is left to hold. Engineers call this metal fatigue.",
    meet: [
      ["A soda can", "Rock the ring back and forth and it comes off in your fingers after a few turns. It is the paper clip again."],
      ["Airplanes", "Two Comet airliners broke up in flight in 1954. Engineers put a cabin in a water tank and pressed it again and again, and it gave way after the equal of about 3,000 flights."],
      ["Railroads", "An axle broke near Versailles in 1842 and wrecked a crowded train. Engineers have studied tired metal ever since."],
    ],
    number: ["3×", "Bend a wire half as far each time and it lasts about three times as many bends."],
    wrong: ["The whole wire gets weak.", "Nearly all of it is as strong as it was. One crack in one place did the damage."],
    about: { name: "Fatigue (material)", wiki: "https://en.wikipedia.org/wiki/Fatigue_(material)" }, see: ["materials/slip", "materials/crack", "mechanics/spring", "objects/safety-pin"],
  },
};
