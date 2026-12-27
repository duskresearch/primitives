import { TAU, along, clamp, hash, lerp, mod, range, smooth, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { mark, skin } from "./parts.mjs";

// Seen from above at night, 1 unit is 1 cm, with the bat's mouth at 0, 0 until it sets off after the moth. Sound covers 343 m in a second. Here it is drawn 300 times slower.
const SOUND = 34300, SLOW = 300, V = SOUND / SLOW, LOOP = 2.2, MOTH = [82, -57];
const FLIGHT = through([[-205, 34], [-150, 30], [-75, 8], [0, 0], [42, -14], [75.5, -51.5]], 24), START = (() => { let best = 0, d = 1e9; FLIGHT.forEach(([x, y], i) => { const q = Math.hypot(x, y); if (q < d) { d = q; best = i; } }); return best / (FLIGHT.length - 1); })();
const LENGTHS = FLIGHT.reduce((a, p, i) => { a.push(i ? a[i - 1] + Math.hypot(p[0] - FLIGHT[i - 1][0], p[1] - FLIGHT[i - 1][1]) : 0); return a; }, []), WHOLE = LENGTHS[LENGTHS.length - 1], AT0 = LENGTHS[Math.round(START * (FLIGHT.length - 1))];
/** Shouts per second when the moth is this far away, in cm: about 10 while searching, 160 at the end. The bat flies 5 m a second. */
const rate = (d) => 10 * 16 ** clamp((200 - d) / 170);
const SHOUTS = (() => { const out = []; let u = 4; while (u < WHOLE) { out.push(u); u += 500 / rate(WHOLE - u + 8); } return out; })();
/** The hedge: leaves on twigs, reaching in from the right. */
const TWIGS = [[[262, 62], [226, 52], [192, 40], [160, 38]], [[226, 52], [206, 66], [186, 74], [164, 88]], [[200, 43], [186, 26], [172, 14]], [[240, 55], [228, 30], [212, 10], [204, -14]], [[276, -84], [240, -68], [206, -66], [174, -54]], [[240, -68], [222, -88], [196, -100]], [[270, 118], [236, 108], [204, 114], [176, 128]]].map((p) => through(p, 10)), COUNT = [15, 11, 7, 11, 14, 8, 12];
const LEAVES = TWIGS.flatMap((tw, j) => range(COUNT[j], (i) => { const n = COUNT[j], q = along(tw, 0.12 + (0.88 * i) / (n - 1)), a = Math.atan2(q.dir[1], q.dir[0]) + (i === n - 1 ? 0 : (i % 2 ? 1 : -1) * (0.75 + 0.35 * hash(i, j))), L = 11 + 5 * hash(i, j + 5); return { p: q.p, a, L, c: [q.p[0] + Math.cos(a) * L * 0.6, q.p[1] + Math.sin(a) * L * 0.6], id: j * 20 + i }; }));
/** How much of the moth is hidden behind leaves that stand between it and the bat, 0 to 1. */
function hidden([x, y]) { const d = Math.hypot(x, y), a = Math.atan2(y, x); return clamp(LEAVES.reduce((k, { c }) => { const e = Math.hypot(...c), off = Math.abs(Math.atan2(c[1], c[0]) - a) * d; return k + smooth(1.5 - off / 6) * smooth((d - e + 3) / 12); }, 0)); }
const echoRed = (look) => mix(look.carmine, look.bone, 0.2);
/** How far each wave of the burst trails behind the first. */
const BURST = [0, 2, 4.4, 7.2, 10.5, 14.4, 19, 24.5], THICK = [0.95, 1.1, 1.25, 1.45, 1.7, 2, 2.3, 2.5];
const heard = (d) => ((2 * d) / SOUND) * 1000;

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "How does a bat find a moth in the dark?",
  live: true, still: 0.99,
  opening: { rot: 0, mx: MOTH[0], my: MOTH[1], ping: 1, many: 0, ring: 0, fan: 0, ears: 0, ray: 0, busy: 0, blind: 0, chase: 0, path: 0, say: 0, away: 0 },
  frame: [-30, -76, 180, 118], tall: [-20, -92, 130, 130],
  title: { set: { rot: -90, mx: 11.5, my: -10.5, many: 1, ping: 0 }, flood: "night", frame: [-20, -16.5, 40, 37], tall: [-17.5, -21, 35, 43], at: "bl", room: [0.38, 0, 1.02, 0.98] },
  beats: [
    { say: "A bat flies through the dark and shouts, too high for our ears. Here you see the sound slowed down 300 times.", set: {}, flood: "night", frame: [-30, -78, 186, 122], tall: [-25, -88, 134, 146], at: "bl" },
    { say: "The shout hits a moth. A little of it bounces back.", set: { busy: 1 }, flood: "night", frame: [72.5, -65, 19, 15.5], tall: [73, -67, 18, 21], at: "r" },
    { say: "An echo from one meter away takes about six thousandths of a second to come home. The wait tells the bat how far off the moth is, so it is somewhere on this circle.", set: { ring: 1, fan: 1, away: 1 }, flood: "night", frame: [-108, -106, 262, 212], tall: [-108, -134, 216, 248], at: "l" },
    { say: "The echo is louder in the ear on the moth's side, and gets there first. That gives the bat the direction.", set: { ears: 1, ray: 1, busy: 1, ring: 1, fan: 1, away: 1 }, flood: "night", frame: [-10, -7.4, 18, 14.8], tall: [-7.5, -9, 13, 17], at: "r" },
    { say: "The circle and the line cross at the moth.", size: "l", set: { ring: 1, ray: 1, away: 1 }, flood: "night", frame: [-31, -90, 172, 116], tall: [-22, -110, 124, 236], at: "tl", room: [0.02, 0, 0.98, 1] },
    { say: "Every leaf and twig sends an echo of its own. Together they make a map, and each new shout draws it again.", set: { blind: 1 }, flood: "night", frame: [-26, -100, 262, 188], tall: [36, -104, 190, 214], at: "bl" },
    { say: "While it searches, the bat shouts about ten times a second. Closing in, it shouts more than 150 times a second, so the map keeps up with the moth.", set: { ping: 0, chase: 1, path: 1, away: 1 }, flood: "night", frame: [-112, -80, 212, 100], tall: [-62, -100, 164, 160], at: "bl" },
    { say: "Sound crosses every meter in the same time, so the wait tells how far. Two ears tell which way. That is enough to catch dinner in the dark.", set: { ping: 0, chase: 1, path: 1, many: 1, away: 1 }, flood: "night", frame: [57, -67, 36, 28], tall: [58, -70, 32, 38], at: "l" },
  ],
  play: { say: "Drag the moth. The farther it flies, the longer the bat waits. Then find a place where the bat can't hear it.", set: { ring: 1, ray: 1, say: 1, mx: 106, my: -22, chase: 0, path: 0, many: 0, ping: 1, away: 0 }, flood: "night", frame: [-24, -84, 240, 172], tall: [-14, -92, 226, 190], at: "bl" },
  handles: [{ keys: ["mx", "my"], ranges: [[26, 200], [-76, 80]], label: ["The moth, nearer and farther", "The moth, left and right of the bat"], value: (s) => (hidden([s.mx, s.my]) > 0.5 ? "The moth is behind the leaves, and the bat hears only leaves" : `The moth is ${(Math.hypot(s.mx, s.my) / 100).toFixed(1)} meters away, and its echo takes ${heard(Math.hypot(s.mx, s.my)).toFixed(1)} thousandths of a second`), from: 9, at: (s, env) => mothAt(s, env.t), drag: (p) => ({ mx: p[0], my: p[1] }) }],
  strip: [2, 3, 6, 7],
  draw(g, s, env) {
    const { look, view: [x0, y0, x1, y1], t } = env, red = echoRed(look), tau = mod(t, LOOP), big = clamp((env.tall ? 24 : 32) * g.px / 3.4, 1, 3.6), M = [s.mx, s.my], mo = mothAt(s, t), d = Math.hypot(...M), lost = env.hands ? hidden(M) : 0;
    const run = lerp(AT0, WHOLE, s.chase), here = along(FLIGHT, run / WHOLE), base = Math.atan2(here.dir[1], here.dir[0]) * smooth(s.chase * 3), B = [here.p[0] * smooth(s.chase * 40), here.p[1] * smooth(s.chase * 40)], head = (s.rot * Math.PI) / 180 + base;
    g.flood(look.night);
    g.rect(x0, y0, x1 - x0, y1 - y0, { fill: g.radial([lerp(x0, x1, 0.2), y0], (x1 - x0) * 0.95, [[0, alpha(mix(look.river, look.night, 0.35), 0.5)], [1, alpha(look.night, 0)]]) });
    // what the wait says: the moth lies somewhere on the edge of this disc
    const known = 1 - lost, swept = s.ring * Math.PI, toMoth = Math.atan2(M[1], M[0]), line = clamp(1.1, 2.6 * g.px, 9 * g.px);
    if (s.ring > 0.01) g.wedge([0, 0], d, toMoth - swept, toMoth + swept, { fill: g.radial([0, 0], d, [[0, alpha(look.river, 0.38)], [0.75, alpha(look.river, 0.32)], [1, alpha(look.river, 0.46)]]), alpha: known });
    branch(g, look, s, tau);
    if (s.path > 0.01) trail(g, look, s, run);
    // the shout: a burst of waves whose pitch falls, so the waves at its tail lie farther apart. A new one leaves every LOOP seconds
    if (s.ping > 0.01) { const toBat = Math.atan2(-M[1], -M[0]);
      for (let n = 0; n < 9; n++) { const out = (tau + (n * LOOP) / 3) * V, on = n % 3 ? smooth(s.busy * 3) : 1; if (on < 0.01) continue; // close up, two more shouts fill the wait
        BURST.forEach((lag, i) => { const r = out - lag, w = 1 - i * 0.1; if (r > 0.5 && r < 330) crest(g, B, r, head, look.bone, THICK[i], on * s.ping * w * (1 - smooth((r - 90) / 230)) * clamp(r / 4)); const e = r - d; if (e > 0.3 && e < d + 60) crest(g, M, e, toBat, red, THICK[i] * 0.85, on * s.ping * w * (1 - lost * 0.95) * (1 - smooth((e - d + 12) / 60)) * clamp(e / 2.5), 1.2); });
        for (const f of LEAVES) if (f.id % 7 === 3) { const r = out - Math.hypot(...f.c); if (r > 1 && r < 50 && s.away < 1) crest(g, [f.c[0] + 130 * s.away, f.c[1]], r, Math.atan2(-f.c[1], -f.c[0]), look.bone, 0.8, 0.24 * on * s.ping * (1 - s.away) * (1 - smooth(r / 50)) * clamp(r / 6), 0.8); } } }
    // title and catch: shout after shout
    if (s.many > 0.01) { const gap = lerp(5.6, 3.1, s.chase), reach = lerp(40, 13, s.chase), m = [Math.cos(head) * 0.2 + B[0], Math.sin(head) * 0.2 + B[1]]; for (let r = mod(t * 1.1, 1) * gap; r < reach; r += gap) crest(g, m, r, head, look.bone, lerp(1.7, 0.95, s.chase) * lerp(0.75, 1.25, r / reach), s.many * (1 - r / reach) ** 0.6 * clamp(r / 2), lerp(0.92, 1, s.chase)); const dm = Math.hypot(mo[0] - B[0], mo[1] - B[1]); for (let r = mod(t * 1.1 - dm / gap, 1) * gap; r < reach * 0.42; r += gap) crest(g, mo, r, Math.atan2(B[1] - mo[1], B[0] - mo[0]), red, lerp(1, 0.6, s.chase), s.many * (1 - r / (reach * 0.42)) ** 0.7 * clamp(r / 1.5), 1.05); }
    // the edge of the disc, and every place on it where the moth could be. What the ears say is a line, and it picks one of them
    if (s.ring > 0.01 && known > 0.01) g.arc([0, 0], d, toMoth - swept, toMoth + swept, { stroke: red, thick: line, cap: "round", alpha: known });
    if (s.fan > 0.01) for (const k of [-4, 4, -3, 3, -2, 2, -1, 1]) { const a = toMoth + (k * TAU / 9) * smooth(clamp(s.fan * 1.4 - 0.1 * Math.abs(k))); moth(g, look, [d * Math.cos(a) + 0.5 * Math.sin(t * 2 + k), d * Math.sin(a) + 0.5 * Math.sin(t * 2.7 + k * 2)], t + k * 0.7, 1, 0.9, big, k * 1.9); }
    if (s.ray > 0.01 && known > 0.01) { const f = s.ray, L = d - 2.4 * big, u = [M[0] / d, M[1] / d]; g.line([[u[0] * 1.6, u[1] * 1.6], [u[0] * lerp(1.6, L, f), u[1] * lerp(1.6, L, f)]], { stroke: red, thick: line * 0.8, cap: "round", alpha: known }); }
    if (s.ray * s.ring > 0 && s.fan < 1) g.glow(mo, 15, red, 0.75 * s.ray * s.ring * (1 - s.fan) * known);
    if (s.blind < 1) moth(g, look, mo, t, 1 - s.blind, lost, big); if (s.blind > 0) points(g, look, s, tau, mo, t, big);
    const beat = Math.exp(-mod(tau * V - 2 * d, (LOOP * V) / 3) / 30), side = clamp(-M[1] / d * 1.4, -1, 1), ear = s.ears * (0.45 + 0.55 * beat);
    bat(g, look, B, head, t, [ear * (0.55 + 0.45 * side), ear * (0.55 - 0.45 * side)], s.blind);
    if (s.ears > 0.3) { const f = clamp((s.ears - 0.3) / 0.5); g.label("Louder", [-2.5, -5], { anchor: "start", size: 19, color: red, alpha: f }).label("Softer", [-2.5, 5.4], { anchor: "start", size: 15, color: mix(look.night, look.bone, 0.75), alpha: f }); }
    if (s.say > 0.4) { const f = clamp((s.say - 0.4) / 0.5); if (known > 0.05) g.label(`${(d / 100).toFixed(1)} m away\n${heard(d).toFixed(1)} thousandths${env.tall ? "\n" : " "}of a second`, [M[0] + ((env.tall && M[0] > 126) || (env.low && M[0] > x1 - 250 * g.px) ? -9 : 9), M[1] + (M[1] < -48 ? (env.tall ? 20 : 15) : env.tall ? -29 : -13)], { anchor: (env.tall && M[0] > 126) || (env.low && M[0] > x1 - 250 * g.px) ? "end" : "start", size: env.tall ? 15 : 17, color: look.bone, alpha: f * known, halo: look.night }); if (lost > 0.05) g.label("Only leaves answer", [M[0], M[1] + (M[1] < -48 ? 17 : -10)], { anchor: "middle", size: 15, color: look.bone, alpha: f * lost, halo: look.night }); }
  },
  notes: {
    answer: "A bat shouts and listens for the echo. The longer the wait, the farther away the moth is, because sound crosses the air at a steady speed. The echo is louder in the ear on the moth's side, which gives the direction. Distance and direction together mark one point, even in full darkness. Finding things by their echo is called echolocation.",
    meet: [["A summer evening", "Bats over a garden are shouting very loudly, but most of the sound is too high for people. A cheap bat detector turns it into clicks you can hear."], ["Moths that answer", "Some tiger moths click back when a bat comes close. The clicks can warn that they taste bad, or jam the bat's hearing."], ["Dolphins", "Toothed whales do the same under water with clicks. Sound travels more than four times faster there, so an echo from the same distance comes back sooner."], ["People", "Some blind people click with their tongues and listen to the echoes to find doors, trees and parked cars."]],
    number: ["5.8 ms", "The wait for an echo from one meter away, there and back. That is less than six thousandths of a second."],
    wrong: ["Bats are blind.", "All bats can see, and some see very well. Sound is what lets most of them hunt small insects when there is no light."],
    about: { name: "Animal echolocation", wiki: "https://en.wikipedia.org/wiki/Animal_echolocation" }, see: ["animals/owl-hearing", "animals/night-eyes"],
  },
};
const mothAt = (s, t) => [s.mx + 0.5 * Math.sin(t * 2.1), s.my + 0.45 * Math.sin(t * 2.9 + 1)];
/** The crest of a sound wave: loudest straight ahead, where it is thickest, and gone to nothing at both ends. */
function crest(g, c, r, a, color, th, strength, open = 1) {
  if (strength < 0.01 || r <= 0) return; const n = clamp(Math.round((open * r) / g.px / 9), 16, 150), t0 = Math.min(Math.max(th, 1.5 * g.px), r * 0.3), at = (u, q) => [c[0] + q * Math.cos(a + open * u), c[1] + q * Math.sin(a + open * u)];
  g.poly([...range(n + 1, (i) => at((2 * i) / n - 1, r)), ...range(n - 1, (i) => { const u = 1 - (2 * (i + 1)) / n; return at(u, r - t0 * (1 - u * u) ** 0.85); })], { fill: color, alpha: strength });
}
/** Brightness of something d away: it lights up as each shout passes and then sinks back. */
const flash = (tau, d, last) => { const x = mod(tau * V - d, LOOP * V); return tau * V + 4 * LOOP * V < d ? 0 : clamp(x / 4) * Math.exp(-x / last); };

const leafLine = ({ p, a, L }) => { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [p[0] + (c * u - s * v) * L, p[1] + (s * u + c * v) * L]; return { rim: [...range(12, (i) => q(i / 11, -0.27 * Math.sin(Math.PI * (i / 11) ** 0.8) ** 0.9 || 0)), ...range(12, (i) => q(1 - i / 11, 0.27 * Math.sin(Math.PI * (1 - i / 11) ** 0.8) ** 0.9 || 0))], rib: [q(-0.12, 0), q(0.93, 0)], veins: range(4, (i) => [[q(0.2 + i * 0.17, 0), q(0.33 + i * 0.17, 0.15)], [q(0.2 + i * 0.17, 0), q(0.33 + i * 0.17, -0.15)]]).flat() }; };
const DRAWN = LEAVES.map((f) => ({ ...f, ...leafLine(f), d: Math.hypot(...f.c) }));
function branch(g, look, s, out) {
  if (s.blind >= 1) return; const green = mix(look.river, look.honey, 0.34), see = (d) => 1 - told(s, d);
  if (s.away >= 1) return; g.with({ at: [130 * s.away, 0] }, () => {
    TWIGS.forEach((tw, i) => g.poly(skin(tw, (u) => lerp(i ? 1 : 1.9, 0.35, u)).outline, { fill: mix(look.tawny, look.night, 0.5), stroke: look.edge, width: 1, alpha: see(Math.hypot(...tw[14])) }));
    for (const f of DRAWN) { const alpha = see(f.d); if (alpha < 0.01) continue; const k = s.ping * flash(out, f.d, 38), c = mix(mix(green, look.night, 0.42 + 0.2 * hash(f.id, 1)), look.bone, 0.62 * k); g.poly(f.rim, { fill: c, stroke: look.edge, width: 1.1, alpha }).poly([...f.rim.slice(0, 12), f.rib[1], f.rib[0]], { fill: shade(c, 0.16), alpha }).line([f.rib, ...f.veins], { stroke: shade(c, -0.3), width: 0.8, alpha }); }
  });
}
/** How far the map has reached: leaves turn into their echoes from the bat outward. */
const told = (s, d) => smooth(clamp((s.blind * 390 - d) / 70));
/** The world as echoes give it: points, each lit when its echo comes home. */
function points(g, look, s, out, mo, t, big) {
  const red = echoRed(look), a = s.blind, home = (d) => told(s, d) * (0.55 + 0.45 * flash(out, d, 40));
  for (const f of DRAWN) { const k = home(f.d) / Math.max(a, 0.01); if (k < 0.01) continue; for (let i = 0; i < 24; i++) { const q = f.rim[i]; g.circle([q[0] + spread(i, f.id) * 0.5, q[1] + spread(i, f.id + 9) * 0.5], 0.45 + 0.35 * hash(i, f.id + 3), { fill: look.bone, alpha: a * k * (0.5 + 0.5 * hash(i, f.id + 4)) }); } for (let i = 0; i < 9; i++) { const u = 0.12 + i * 0.095, m = [lerp(f.rib[0][0], f.rib[1][0], u), lerp(f.rib[0][1], f.rib[1][1], u)], q = f.rim[i + 2], w = 0.5 * hash(i, f.id + 6); g.circle(i % 2 ? m : [lerp(m[0], q[0], w), lerp(m[1], q[1], w)], 0.36, { fill: look.bone, alpha: a * k * 0.7 }); } }
  for (const tw of TWIGS) for (let i = 0; i < tw.length; i += 1) g.circle([tw[i][0] + spread(i, 4) * 0.8, tw[i][1] + spread(i, 5) * 0.8], 0.42, { fill: look.bone, alpha: 0.6 * home(Math.hypot(...tw[i])) });
  const W = mothShape(t), k = home(Math.hypot(...mo)); g.glow(mo, 14, red, 0.6 * a * k); for (const w of [...W.fore, ...W.hind]) for (let i = 0; i < w.length; i += 3) g.circle([mo[0] + w[i][0] * big * 1.5, mo[1] + w[i][1] * big * 1.5], 0.5, { fill: red, alpha: a * (0.5 + 0.5 * k) });
}
const mothShape = (t) => { const f = 0.8 + 0.2 * Math.sin(t * 9), w = (pts) => [-1, 1].map((q) => through(pts.map(([x, y]) => [x, q * y * f]), 7, true)); return { f, fore: w([[0.6, 0.16], [1.0, 0.8], [1.32, 1.6], [1.3, 2.36], [0.86, 2.5], [0.3, 2.12], [-0.22, 1.36], [-0.3, 0.22]]), hind: w([[-0.05, 0.2], [-0.1, 1.3], [-0.55, 1.78], [-1.15, 1.62], [-1.5, 1.05], [-1.1, 0.2]]) }; };
/** A moth from above, 5 cm across. lost: how far it sinks into the night. */
function moth(g, look, at, t, a, lost, big = 1, rot = -0.5) {
  const W = mothShape(t), near = g.px < 0.09 * big, C = (k) => mix(k, look.night, 0.5 * lost), pale = mix(look.bone, look.tawny, 0.16), brown = mix(look.tawny, look.coal, 0.42), o = { stroke: look.edge, width: 1.3 };
  const inner = (w, root, k) => w.map((p) => [lerp(root[0], p[0], k), lerp(root[1], p[1], k)]), veins = (w, root, from, n) => g.line(range(n, (i) => { const e = w[Math.round(from + i * 5.4) % w.length]; return [[lerp(root[0], e[0], 0.12), lerp(root[1], e[1], 0.12)], [lerp(root[0], e[0], 0.93), lerp(root[1], e[1], 0.93)]]; }), { stroke: C(brown), width: 0.9, alpha: 0.5 });
  g.with({ at, rot: rot + 0.12 * Math.sin(t * 1.7), scale: big, alpha: a }, () => {
    W.hind.forEach((w, i) => { const q = i ? 1 : -1, r = [-0.3, q * 0.2]; g.poly(w, { fill: C(mix(look.tawny, look.bone, 0.18)), ...o }).poly(inner(w, r, 0.86), { fill: C(mix(look.tawny, look.bone, 0.52)) }); if (near) veins(w, r, 8, 5); });
    W.fore.forEach((w, i) => { const q = i ? 1 : -1, r = [0.2, q * 0.2], band = (x, lean) => through(range(8, (j) => [x + lean * (j / 7) + (j % 2 ? 0.09 : -0.05), q * W.f * (0.12 + j * 0.36)]), 5);
      g.poly(w, { fill: C(brown), ...o }).poly(inner(w, r, 0.91), { fill: C(pale) });
      g.with({ clip: inner(w, r, 0.91) }, () => { g.poly(range(9, (j) => [-0.4 + 0.5 * (j / 8), q * j * 0.35]).concat([[-1, q * 3], [-1, 0]]), { fill: C(mix(look.tawny, look.bone, 0.5)) }); for (const [x, u, l] of [[0.2, 0.2, 0.34], [0.78, 0.12, 0.42]]) g.line(band(x, l), { stroke: C(brown), thick: u }); if (near) veins(w, r, 4, 8); });
      g.circle([0.66, q * W.f * 1.42], 0.23, { fill: C(look.coal) }).circle([0.66, q * W.f * 1.42], 0.13, { fill: C(look.honey) }).circle([0.62, q * W.f * 1.42 - 0.04], 0.045, { fill: C(look.bone) }); });
    const b = skin(range(13, (i) => [1.2 - i * 0.24, 0]), (u) => 0.1 + 0.32 * Math.sin(Math.PI * clamp(0.12 + u * 0.86)) ** 0.7); g.poly(b.outline, { fill: C(mix(look.tawny, look.bone, 0.24)), ...o }).line(range(6, (i) => [b.at(0.45 + i * 0.09, -0.85), b.at(0.45 + i * 0.09, 0.85)]), { stroke: C(brown), width: 1.1 });
    if (near) g.line(range(90, (i) => { const x = 0.95 - 0.9 * hash(i, 71), y = 0.36 * spread(i, 72); return [[x, y], [x - 0.2, y * 1.35]]; }), { stroke: C(i90(look)), width: 1.1, alpha: 0.85 });
    for (const q of [-1, 1]) { const h = through([[1.08, q * 0.14], [1.5, q * 0.42], [1.82, q * 0.9]], 7); g.line(h, { stroke: C(look.bone), width: 1.4 }); if (near) g.line(range(11, (i) => { const p = h[3 + i]; if (!p) return [h[0], h[0]]; const l = 0.2 * Math.sin(Math.PI * (0.15 + 0.75 * (i / 11))); return [[p[0] - l, p[1] + q * l * 0.7], p, [p[0] + l, p[1] - q * l * 0.7 + q * 0.1]]; }), { stroke: C(look.bone), width: 0.9 }); g.circle([1.03, q * 0.2], 0.1, { fill: look.coal }); } // the feathered feelers of a male
  });
}
const i90 = (look) => mix(look.bone, look.tawny, 0.3);
/** A mark for every shout along the flight. */
function trail(g, look, s, run) {
  const done = FLIGHT.filter((_, i) => LENGTHS[i] <= run - 6); if (done.length > 1) g.line(done, { stroke: look.bone, width: 1.2, alpha: 0.4 * s.path, dash: [2, 6] });
  for (const u of SHOUTS) { if (u > run - 2) break; const q = along(FLIGHT, u / WHOLE), a = Math.atan2(q.dir[1], q.dir[0]), k = s.path * smooth((run - u) / 10), ahead = lerp(1, smooth((run - u - 11) / 6), s.many); crest(g, q.p, 10, a, look.bone, 1.6, 0.92 * k * ahead, 0.95); g.circle(q.p, Math.min(0.9, 3 * g.px), { fill: look.bone, alpha: k }); }
}

/** A big brown bat from above, 32 cm across, its mouth at `at`. ears: how loud each one hears, [left, right] from 0 to 1. */
function bat(g, look, at, rot, t, ears, dark) {
  const beat = Math.sin(t * 3.3), sy = 0.93 + 0.07 * beat, web = mix(mix(look.tawny, look.coal, 0.56), look.carmine, 0.1), fur = mix(look.tawny, look.coal, 0.34), rib = mix(look.tawny, look.bone, 0.34), red = echoRed(look), O = { stroke: look.edge, width: 1.5 };
  g.with({ at, rot }, () => g.with({ at: [-7.7, 0] }, () => {
    for (const q of [-1, 1]) {
      const p = (x, y) => [x - (1 - beat) * 0.0045 * y * y, q * y * lerp(1, sy, clamp(y / 6))], S = p(2.4, 1.4), E = p(-0.6, 4.7), W = p(4.1, 7.5), f3 = [W, p(3.7, 11.2), p(1.5, 14.2), p(-2.4, 16)], f4 = [W, p(0.2, 10.4), p(-6.3, 12.3)], f5 = [W, p(-1.9, 7.8), p(-7.4, 7.7)], A = p(-7.3, 1.9), T = [-9.7, 0], scallop = (a, b, k) => { const m = [(a[0] + b[0]) / 2 + k, (a[1] + b[1]) / 2]; return through([a, m, b], 8); };
      const lead = through([S, p(4.2, 4.2), W], 8), edge = [...lead, ...through(f3, 8), ...scallop(f3[3], f4[2], 1.5), ...scallop(f4[2], f5[2], 1.7), ...scallop(f5[2], A, 1.9), ...scallop(A, T, 0.5), [2, 0]];
      g.poly(edge, { fill: g.linear(p(0, 1), p(-3, 16), [[0, shade(web, -0.12)], [0.5, web], [1, shade(web, 0.12)]]), ...O });
      g.with({ clip: edge }, () => { // the skin sags between the bones, and catches light on one side of each
        for (const [a, b, c, k] of [[f3[3], W, f4[2], 0.1], [f4[2], W, f5[2], 0.1], [f5[2], E, A, 0.07]]) { const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; g.poly([b, m, q < 0 ? a : c], { fill: shade(web, 0.35), alpha: 0.28 }); g.line(range(5, (i) => [[lerp(b[0], m[0], 0.35 + i * 0.13), lerp(b[1], m[1], 0.35 + i * 0.13) - 0.5 - i * 0.16], [lerp(b[0], m[0], 0.42 + i * 0.13), lerp(b[1], m[1], 0.42 + i * 0.13) + 0.5 + i * 0.16]]), { stroke: shade(web, -0.4), width: 0.8, alpha: 0.55 }); }
      });
      const bone = (pts, a, b) => { const s = skin(through(pts, 8), (u) => lerp(a, b, u)).outline; g.poly(s, { fill: rib, stroke: look.edge, width: 0.9 }); };
      bone([A, p(-7.7, 0.9), T], 0.09, 0.05); bone(f5, 0.17, 0.06); bone(f4, 0.17, 0.06); bone(f3, 0.21, 0.06); bone([E, p(1.9, 6), W], 0.4, 0.26); g.poly(skin(through([S, [(S[0] + E[0]) / 2 - 0.2, (S[1] + E[1]) / 2], E], 8), (u) => lerp(0.62, 0.36, u)).outline, { fill: shade(fur, 0.14), stroke: look.edge, width: 1.1 }).circle(E, 0.36, { fill: rib, stroke: look.edge, width: 0.9 }); for (const j of [f3[1], f3[2], f4[1], f5[1]]) g.circle(j, 0.2, { fill: rib, stroke: look.edge, width: 0.8 });
      g.circle(W, 0.34, { fill: rib, stroke: look.edge, width: 1 }).poly(mark([W, p(5.2, 7.5), p(5.7, 8.1)], 0.16), { fill: rib, stroke: look.edge, width: 0.8 });
      g.line([[-6.6, q * 1.2], A], { stroke: look.edge, thick: 0.62, cap: "round" }).line([[-6.6, q * 1.2], A], { stroke: fur, thick: 0.4, cap: "round" });
    }
    const spine = range(41, (i) => [4.6 - i * 0.29, 0]), body = skin(spine, (u) => 2.15 * Math.sin(Math.PI * clamp(0.16 + 0.8 * u)) ** 0.62 * (1 - 0.34 * u));
    for (const q of [-1, 1]) g.poly(range(26, (i) => { const u = 0.1 + i * 0.033; return [body.at(u, q * 0.9), body.at(u + 0.075, q * (1.02 + 0.06 * hash(i, 5))), body.at(u + 0.06, q * 0.9)]; }), { fill: fur, stroke: look.edge, width: 1 });
    g.poly(body.outline, { fill: fur, ...O }); g.with({ clip: body.outline }, () => { g.poly([...range(41, (i) => body.at(i / 40, 0.25)), ...range(41, (i) => body.at(1 - i / 40, 1.3))], { fill: shade(fur, -0.26), alpha: 0.75 }); const tuft = (n, c, seed) => g.line(range(n, (i) => { const u = hash(i, seed), v = spread(i, seed + 1), l = 0.02 + 0.03 * hash(i, seed + 2), k = 0.16 * spread(i, seed + 3); return [body.at(u, v), body.at(Math.min(1, u + l * 0.55), v * 1.05 + k * 0.35), body.at(Math.min(1, u + l), v * 1.12 + k)]; }), { stroke: c, width: 1, alpha: 0.7 }); tuft(330, shade(fur, -0.42), 3); tuft(260, shade(fur, 0.34), 11); });
    // the ears: deep cups open to the front, with a small upright flap inside
    for (const q of [-1, 1]) { const loud = ears[q < 0 ? 0 : 1], e = (x, y) => [x, q * y], cup = through([e(4.5, 0.75), e(4.0, 1.9), e(4.35, 3.25), e(5.35, 3.95), e(6.15, 3.5), e(6.2, 2.4), e(5.85, 1.25)], 8, true), inner = through([e(4.95, 1.15), e(4.65, 2.1), e(4.95, 3.1), e(5.45, 3.5), e(5.9, 3.15), e(5.9, 2.3), e(5.6, 1.4)], 8, true);
      if (loud > 0.02) g.glow(e(5.3, 2.4), 4.2, red, 0.9 * loud); g.poly(cup, { fill: shade(fur, -0.2), ...O }).poly(inner, { fill: mix(mix(look.coal, look.tawny, 0.36), red, loud), stroke: look.edge, width: 0.9 }); g.line(range(3, (i) => through([e(4.9 + i * 0.12, 1.7 + i * 0.5), e(5.3, 1.75 + i * 0.52), e(5.75, 1.6 + i * 0.55)], 5)), { stroke: shade(fur, -0.5), width: 0.9, alpha: 0.7 }).poly(mark([e(5.15, 1.1), e(5.6, 1.75), e(5.75, 2.35)], 0.17), { fill: fur, stroke: look.edge, width: 0.9 }); }
    const skull = through([[3.6, 0], [4.1, -1.25], [5.2, -1.42], [6.2, -1.0], [7.0, -0.72], [7.6, -0.42], [7.72, 0], [7.6, 0.42], [7.0, 0.72], [6.2, 1.0], [5.2, 1.42], [4.1, 1.25]], 7, true);
    g.poly(skull, { fill: fur, ...O }); g.with({ clip: skull }, () => { g.poly([[3, 0.3], [8, 0.2], [8, 2], [3, 2]], { fill: shade(fur, -0.24), alpha: 0.6 }).poly(through([[6.7, -0.9], [7.0, 0], [6.7, 0.9], [8.2, 1], [8.2, -1]], 5, true), { fill: mix(look.coal, look.tawny, 0.32) }); g.line(range(60, (i) => { const x = 3.8 + 2.9 * hash(i, 31), y = 1.35 * spread(i, 32); return [[x, y], [x - 0.42, y * 1.1]]; }), { stroke: shade(fur, -0.42), width: 1, alpha: 0.55 }); });
    for (const q of [-1, 1]) g.circle([6.35, q * 0.82], 0.17, { fill: look.coal, stroke: look.edge, width: 0.8 }).circle([6.39, q * 0.82 - 0.06], 0.05, { fill: look.bone }).ellipse([7.5, q * 0.2], 0.12, 0.08, { fill: look.coal }, q * 0.6);
  }));
}
