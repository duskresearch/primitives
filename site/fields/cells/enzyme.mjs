// Invertase from yeast, cut through its pocket, and the sugar it splits. 24 units = 1 nm, so the molecules, the links and the whole enzyme fit together at true size.
// The deep end of the pocket takes the five-sided ring first, as in the real one. Everything about sugar number i comes from q - i:
// 0 where it drifted, 0.42 at rest in the pocket. Then as in the real one: one dark link (a glutamate) hands the bond a hydrogen, the other (an aspartate) takes hold of
// the five-sided ring, at 0.6 the bond lets go, at 0.8 a water comes in, gives its hydrogen back to the first link and leaves with the five-sided ring. 1: both halves away.
// On phones everything stands upright, with the mouth of the pocket to the sky.
import { clamp, hash, lerp, phase, range, spread, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { lumps, near, water } from "./parts.mjs";

const D = 7.6, BEND = 0.72, PULL = [-2.3, 0.5]; // half the distance between the rings, how far out of line the pocket holds them, and how far the bond is stretched before it breaks
// the bent sugar the pocket is shaped around: the five-sided ring at [D, 0], the bond at [0, 0], the six-sided ring swung down
const FIVE = [D, 0], SIX = [-D * Math.cos(BEND), D * Math.sin(BEND)];
const gapTo = (p) => Math.min(Math.hypot(p[0] - FIVE[0], p[1] - FIVE[1]) - 7.9, Math.hypot(p[0], p[1]) - 5, Math.hypot(p[0] - SIX[0], p[1] - SIX[1]) - 8.6);
const LINK = 6.3;
/** The links that line the pocket, laid side by side around the bent sugar, from the upper lip to the lower one. */
const LINING = (() => {
  const out = [], onto = (p) => { for (let k = 0; k < 12; k++) { const e = 0.05, f = gapTo(p) - LINK, gx = (gapTo([p[0] + e, p[1]]) - gapTo(p)) / e, gy = (gapTo([p[0], p[1] + e]) - gapTo(p)) / e; p = [p[0] - f * gx, p[1] - f * gy]; } return p; };
  let p = onto([SIX[0] - 1, SIX[1] - 16]); out.push(p);
  for (let i = 0; i < 24; i++) { let best = null; for (let a = 0; a < 72; a++) { const q = onto([p[0] + 11.4 * Math.cos((a / 72) * TAU), p[1] + 11.4 * Math.sin((a / 72) * TAU)]), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (Math.abs(l - 11.4) > 0.7) continue; const cw = (p[0] - 0) * (q[1] - 3) - (p[1] - 3) * (q[0] - 0); if (cw > 0 && (!best || cw > best[1])) best = [q, cw]; } if (!best) break; p = best[0]; if (p[0] < SIX[0] - 4 && p[1] > 0) break; if (out.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 9)) out.push(p); }
  return out;
})();
const WALL = (p) => { const a = Math.atan2(p[1], (p[0] - 62) / 1.12), r = Math.hypot((p[0] - 62) / 1.12, p[1]); return r - 73 - 5 * Math.sin(a * 3 + 1) - 4 * Math.sin(a * 5); };
const mouth = (p) => p[0] < SIX[0] + 2 && Math.abs(p[1] - 2) < 13.5 + 0.5 * Math.max(0, SIX[0] - p[0]);
const packed = (keep, seed, gap) => range(20 * 21, (n) => { const i = n % 20, j = Math.floor(n / 20); return [-28 + (i + (j % 2) / 2) * gap + 2.4 * spread(n, seed), -100 + j * gap * 0.87 + 2.4 * spread(n, seed + 1), 6.7 + 1.7 * hash(n, seed + 2), n]; }).filter((p) => WALL(p) < 0 && keep(p));
const FRONT = packed((p) => gapTo(p) > LINK * 2 + 1.6 && !mouth(p), 11, 12), BACK = packed((p) => WALL(p) < -4, 31, 12.5);
// the two links that do the cutting reach in from above and below the bond
const near0 = (up) => LINING.reduce((b, p, i) => { const d = Math.hypot(p[0] + (up ? -1 : 0), p[1] - (up ? -11 : 11)); return p[1] < 0 === up && d < b[1] ? [i, d] : b; }, [0, 1e9])[0], CUT = [near0(true), near0(false)];

const [GIVER, TAKER] = CUT.map((i) => { const q = LINING[i], l = Math.hypot(...q); return [q[0] * (1 - 2.2 / l), q[1] * (1 - 2.2 / l)]; });
const TO = Math.atan2(GIVER[1], GIVER[0]), HOME = [GIVER[0] - (LINK + 0.9) * Math.cos(TO), GIVER[1] - (LINK + 0.9) * Math.sin(TO)], HR = 1.9; // where the first link keeps its hydrogen, and how big one is
const ATOM = [D - 6.7, 0], WET = 0.73; // where the water comes to rest, and its size
const upright = (env) => (env.tall ? Math.PI / 2 : 0), page = (p, env) => (env.tall ? [-p[1], p[0]] : p), seen = (env) => (env.tall ? { view: [env.view[1], -env.view[2], env.view[3], -env.view[0]] } : env);
const hydrogen = (g, look, p) => lumps(g, look, [[...p, HR]], look.cream, { width: 0.9 });
function body(g, look, u, tall) {
  const tones = [shade(look.wheat, -0.08), look.wheat, mix(look.wheat, look.skin, 0.13), shade(look.wheat, 0.09), look.wheat], rim = shade(look.wheat, 0.24), deep = mix(shade(look.wheat, -0.5), look.stain, 0.22);
  g.shadow([76, tall ? -14 : 14], 92, 84, 0.24);
  g.poly(range(40, (i) => { const a = (i / 40) * TAU, c = [68 + 72 * Math.cos(a), 60 * Math.sin(a)]; return c; }), { fill: deep });
  lumps(g, look, BACK.map((p) => [p[0], p[1], p[2] + 0.6, shade(deep, 0.1 * spread(p[3], 2))]), deep);
  return () => { // the near half, drawn after what the pocket holds
    lumps(g, look, FRONT.map((p) => [p[0], p[1], p[2], tones[Math.floor(hash(p[3], 9) * 5)]]), look.wheat);
    lumps(g, look, LINING.filter((_, i) => !CUT.includes(i)).map((p) => [...p, LINK]), rim);
    // the hydrogen goes from the first link to the bond, and the next one comes back from the water
    const give = phase(u, 0.45, 0.52), back = phase(u, 0.8, 0.87), O = [0, 0], top = [3.7 * Math.cos(TO), 3.7 * Math.sin(TO)], from = [ATOM[0] + 4.4 * WET * Math.cos(TO), ATOM[1] + 4.4 * WET * Math.sin(TO)];
    if (u < 0.6) { const st = phase(u, 0.53, 0.6); hydrogen(g, look, [lerp(HOME[0], top[0], give) + PULL[0] * st, lerp(HOME[1], top[1], give) + PULL[1] * st]); } else if (u > 0.8) hydrogen(g, look, [lerp(from[0], HOME[0], back), lerp(from[1], HOME[1], back)]);
    // the other link takes hold of the five-sided ring by the corner the bond is on
    const grab = phase(u, 0.48, 0.55) * (1 - phase(u, 0.79, 0.85)), low = [TAKER[0] - 0.5 * grab, TAKER[1] - 1.5 * grab], corner = [D - 4.5, 0.6], tip = [lerp(low[0], corner[0], grab), lerp(low[1], corner[1], grab)], hue = mix(look.stain, look.cream, 0.14);
    if (grab > 0.02) g.line([low, tip], { stroke: look.edge, thick: 1.8 + 2 * g.px, cap: "round" }).line([low, tip], { stroke: shade(hue, 0.3), thick: 1.8, cap: "round" });
    lumps(g, look, [[...GIVER, LINK], [...low, LINK]], hue);
  };
}
/** One ring: n corners, one of them oxygen, with its side groups as knobs. */
function ring(g, look, { at, rot, n, r, color }) {
  const s = range(n, (i) => [r * Math.cos((i / n) * TAU + rot) + at[0], r * Math.sin((i / n) * TAU + rot) + at[1]]), out = s.map((_, i) => { const a = (i / n) * TAU + rot; return [at[0] + (r + 2.7) * Math.cos(a), at[1] + (r + 2.7) * Math.sin(a)]; }).filter((_, i) => i > 0 && i < n - (n > 5 ? 1 : 0));
  g.line(out.map((q) => [q, at]), { stroke: look.edge, thick: 1.3 + 2 * g.px }); lumps(g, look, out.map((q) => [...q, 1.5]), shade(color, 0.12), { width: 0.9 });
  g.poly(s, { stroke: look.edge, thick: 2.7 + 2.2 * g.px, join: "round" }).poly(s, { stroke: shade(color, -0.16), thick: 2.7, join: "round" }).poly(s, { fill: mix(color, look.jelly, 0.42), stroke: shade(color, 0.22), thick: 1, join: "round" });
}
const tint = (look) => ({ six: look.cream, five: mix(look.stain, look.cream, 0.52), odd: mix(look.teal, look.cream, 0.45) });
/** Two rings on one bond. at: the bond. bend: radians. apart: 0 joined. mates: "five" is sugar, "odd" is milk sugar. */
function sugar(g, look, { at, rot = 0, bend = 0, mate = "five", part, held, cap, wet }) {
  const C = tint(look), c = Math.cos(rot), s = Math.sin(rot), P = ([x, y]) => [at[0] + x * c - y * s, at[1] + x * s + y * c], five = part?.five ?? held ?? { at: P([D, 0]), rot }, six = part?.six ?? { at: P([-D * Math.cos(bend), D * Math.sin(bend)]), rot: rot - bend }, link = part?.link ?? at;
  const e = (q, r, k) => [q.at[0] + r * Math.cos(q.rot + k), q.at[1] + r * Math.sin(q.rot + k)], rod = (a, b, w = 1.8) => g.line([a, b], { stroke: look.edge, thick: w + 2 * g.px }).line([a, b], { stroke: look.skin, thick: w });
  rod(e(six, 4, 0), link); if (!part) rod(link, e(five, 4, Math.PI), held ? lerp(1.8, 0.9, clamp(Math.hypot(...at) / 2.35)) : 1.8);
  ring(g, look, { at: six.at, rot: six.rot, n: 6, r: 4.5, color: C.six }); ring(g, look, { at: five.at, rot: five.rot + Math.PI, n: mate === "five" ? 5 : 6, r: mate === "five" ? 4 : 4.7, color: C[mate] });
  if (wet !== undefined) { const r = lerp(WET, 0.6, wet), c = e(five, 6.7, Math.PI), a = five.rot + Math.PI + 0.12; lumps(g, look, [[c[0] + 4.4 * r * Math.cos(a), c[1] + 4.4 * r * Math.sin(a), HR, look.cream], [...c, 4.6 * r]], look.teal, { width: 0.9 }); } // what the water left on it
  if (cap !== undefined) hydrogen(g, look, [link[0] + 3.7 * Math.cos(cap), link[1] + 3.7 * Math.sin(cap)]);
  lumps(g, look, [[...link, 2.7]], look.skin);
}
const curve = (P, t) => { const u = 1 - t, m = (i) => u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]; return [m(0), m(1)]; };
// where each sugar waits, and where its halves end up. The first one, number 0, is the one in the close-ups
const SLOT = [[-205, -34, 0.5], [-122, 62, 2.2], [-240, 46, -0.6], [-104, -72, 0.42], [-176, -84, 1.2], [-250, -84, 2.7], [-180, 74, 0.4], [-118, -46, 0.5], [-262, 8, 1.7], [-268, -30, -0.4], [-196, 0, 2.4], [-296, -50, 0.9], [-300, 70, 1.5], [-78, 62, 0.2], [-140, -104, 2], [-330, 10, 0.3]];
const AWAY = (n, i = n % 7) => [[-88 - 25 * i, -30 - 26 * ((i * 2) % 3) - 12 * hash(i, 22), 5 * hash(i, 23)], [-76 - 26 * i, 26 + 22 * ((i * 2) % 3) + 10 * hash(i, 25), 5 * hash(i, 26)]];
const drift = (i, t, k) => [k * (2.2 * Math.sin(t * 0.7 + i * 2.1) + 1.2 * Math.sin(t * 1.3 + i)), k * (2.2 * Math.sin(t * 0.8 + i * 1.7) + 1.2 * Math.sin(t * 1.1 + i * 3))];
/** Sugar number i at its own stage u of the work. */
function worked(i, u, t) {
  const [x, y, r] = SLOT[i % SLOT.length], calm = 1 - phase(u, 0, 0.2), d = drift(i, t, calm), k = phase(u, 0, 0.42), at = curve([[x + d[0], y + d[1]], [lerp(x, -80, 0.6), y * 0.9], [-60, -4], [0, 0]], k), rot = lerp(r + 0.12 * calm * Math.sin(t * 0.6 + i), 0, phase(k, 0.1, 0.85)), bend = BEND * phase(u, 0.27, 0.42), st = phase(u, 0.53, 0.6);
  if (u <= 0.6) return { at: [at[0] + PULL[0] * st, at[1] + PULL[1] * st], rot, bend, held: st > 0 ? { at: FIVE, rot: 0 } : undefined };
  // cut: the six-sided half leaves with the oxygen of the bond, then the five-sided one follows
  const [A, B] = AWAY(i), a = phase(u, 0.6, 0.95), b = phase(u, 0.84, 1), six = curve([[SIX[0] + PULL[0], SIX[1] + PULL[1]], [-34, SIX[1] + 6], [-70, 10], [A[0], A[1]]], a), five = curve([FIVE, [-34, -2], [-62, 14], [B[0], B[1]]], b), da = drift(i + 5, t, a), db = drift(i + 9, t, b), sr = lerp(-BEND, A[2], a);
  const S = [six[0] + da[0], six[1] + da[1]], reach = lerp(D, 7.2, a);
  return { at, cap: TO + sr + BEND, wet: u > 0.8 ? phase(u, 0.8, 0.9) : undefined, part: { six: { at: S, rot: sr }, five: { at: [five[0] + db[0], five[1] + db[1]], rot: lerp(0, B[2], b) }, link: [S[0] + reach * Math.cos(sr), S[1] + reach * Math.sin(sr)] } };
}
const MILK = [-122, 50]; // the milk sugar's way in ends where its first ring meets the lining
const milk = (s) => { const k = phase(Math.min(s.m, 1 - 0.6 * s.solo * phase(s.q - 7, 0.16, 0.34)), 0, 1), d = drift(3, 0, 1 - k), p = curve([[MILK[0] + d[0], MILK[1] + d[1]], [-96, 40], [-60, 3], [-13.5, 0]], k); return { at: p, rot: lerp(-0.7, 0, phase(k, 0.1, 0.85)), bend: 0, mate: "odd" }; };

export default {
  ask: "Sugar in water takes centuries to come apart by itself. How does an enzyme split it in less than a thousandth of a second?",
  live: true, still: 0.8,
  opening: { q: 0.25, wet: 0, hit: 0, crowd: 0, m: 0, milk: 0, solo: 0, dl: 0, dr: 0 },
  frame: [-100, -84, 236, 168], tall: [-84, -100, 168, 236],
  title: { set: {}, frame: [-78, -66, 176, 132], tall: [-79, -92, 158, 232], room: [0.4, 0.02, 1, 1], tallRoom: [0, 0.08, 1, 0.725], at: "bl" },
  beats: [
    { say: "This is table sugar: two rings on one bond. Leave some in water at room temperature, and it takes 440 years for half of it to come apart.", at: "r", set: { q: 0, wet: 1, dr: 1 }, frame: [-236, -58, 62, 48], tall: [9, -238, 50, 66], room: [0, 0.04, 0.64, 1] },
    { say: "The bond breaks only when a ring is pulled as far out as the dashed line. A knock from water almost never moves it that far.", at: "l", set: { q: 0, wet: 1, hit: 1, dl: 1 }, frame: [-229, -61, 48, 45], tall: [11, -234, 44, 58], room: [0.36, 0.04, 1, 1] },
    { say: "This is an enzyme, a protein with a pocket in it. Sugars drift past, shaken about by the water, until one tumbles in the right way around.", at: "bl", set: { q: 0.04, crowd: 1 }, frame: [-262, -104, 400, 200], tall: [-98, -212, 196, 346], room: [0.01, 0.06, 1, 0.8] },
    { say: "The pocket is choosy. Milk sugar has two six-sided rings, and the deep end is too narrow for either. It stops at the door.", at: "l", set: { q: 0.04, crowd: 1, m: 1, milk: 1 }, frame: [-52, -44, 112, 88], tall: [-50, -50, 100, 142], room: [0.3, 0, 1, 1] },
    { say: "Table sugar fits. Its five-sided ring goes to the deep end, and the bond comes to rest between two dark links.", at: "l", set: { q: 0.42, crowd: 1 }, frame: [-34, -32, 80, 64], tall: [-34, -36, 68, 94], room: [0.32, 0, 1, 1] },
    { say: "One dark link hands the bond a hydrogen atom, the small white ball, and that weakens it. The other takes hold of the five-sided ring and pulls.", at: "l", set: { q: 0.594, crowd: 1 }, frame: [-23, -23, 50, 46], tall: [-23, -24, 46, 60], room: [0.34, 0.02, 0.96, 1] },
    { say: "The bond lets go.", size: "l", at: "l", set: { q: 0.715, crowd: 1 }, frame: [-34, -30, 68, 58], tall: [-32, -42, 64, 84], room: [0.36, 0.02, 1, 1] },
    { say: "The halves drift out, and the next sugar slides in. The enzyme can split ten thousand in a second, because its two links weaken the bond and pull on it every time. A knock from water almost never breaks it.", at: "bl", set: { q: 7, crowd: 1 }, frame: [-262, -104, 400, 196], tall: [-98, -212, 196, 372], room: [0.01, 0.03, 1, 0.75] },
  ],
  play: { say: "Push the sugar into the pocket until its bond breaks, and pull the halves out. Then try to get the milk sugar in. It has the green ring.", at: "bl", set: { q: 7.12, m: 0, milk: 1, crowd: 0, solo: 1 }, frame: [-138, -74, 204, 144], tall: [-80, -146, 160, 272], room: [0.02, 0.02, 1, 0.8] },
  handles: [
    { key: "q", min: 7, max: 8, label: "The sugar, from the water into the pocket and out again", from: 9, keeps: true, value: (s) => { const u = s.q - 7; return u < 0.3 ? "In the water, in one piece" : u < 0.45 ? "In the pocket, in one piece" : u < 0.6 ? "In the pocket, with its bond giving way" : u < 0.95 ? "Split in two, on the way out" : "Two halves, back in the water"; }, at: (s, env) => { const w = worked(7, clamp(s.q - 7), 0); return page(w.part ? w.part.six.at : w.at, env); } },
    { key: "m", min: 0, max: 1, label: "The milk sugar, from the water to the pocket", from: 9, keeps: true, value: (s) => (s.m > 0.9 ? "Stopped at the door of the pocket" : "Out in the water"), at: (s, env) => page(milk(s).at, env) },
  ],
  thumb: 0, strip: [2, 5, 6, 8],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, n = Math.max(0, Math.floor(s.q)), hold = clamp(s.q - n), eye = seen(env);
    g.with({ rot: upright(env) }, () => {
      const front = body(g, look, hold, env.tall);
      const one = (o) => near(eye, Math.min(o.at[0], o.part?.six.at[0] ?? 1e9) - 260, -230, 260, 230) && sugar(g, look, o), inside = [], outside = [];
      for (let i = 0; i < SLOT.length; i++) {
        const u = s.q - i, on = i === n || u > 0, show = i === 0 || on ? 1 : phase(s.crowd, 0.08 * (i % 5), 0.6 + 0.08 * (i % 5)), gone = i === 7 ? 1 - phase(s.solo, 0, 0.7) : Math.max(1 - show, phase(s.solo, 0.03 * i, 0.5 + 0.03 * i)), w = worked(i, clamp(u), i === 7 ? 0 : t); if (gone > 0.995) continue;
        const push = -520 * gone, m = (p) => [p[0] + push, p[1]]; w.at = m(w.at); if (w.held) w.held = { at: m(w.held.at), rot: 0 }; if (w.part) { w.part.six.at = m(w.part.six.at); w.part.five.at = m(w.part.five.at); w.part.link = m(w.part.link); }
        if (i === 0 && s.hit > 0) { w.bend = Math.max(w.bend ?? 0, s.hit * 0.26 * knock(t)); ghost(g, look, w, s.hit); }
        (u > 0.05 && u < 1 ? inside : outside).push(w);
      }
      outside.forEach(one); inside.forEach(one);
      if (s.milk > 0.01) { const o = milk(s), e = 1 - phase(s.milk, 0.1, 1), way = env.tall ? 1 : s.solo; o.at = [o.at[0] - e * lerp(60, 420, way), o.at[1] + e * lerp(210, 40, way)]; // it comes in clear of the words
        sugar(g, look, o); }
      // one molecule of water finishes the job: it slips in once the first half is out of the way
      const wi = phase(hold, 0.69, 0.8); if (wi > 0 && hold <= 0.8) water(g, look, { at: curve([[-150, -84], [-70, -40], [-22, -6], ATOM], wi), rot: TO - 0.91 + 3 * (1 - wi), scale: WET });
      front();
      if (s.wet > 0.01) bath(g, look, env, s, t);
    });
  },
  notes: {
    answer: "Enzymes speed up chemical reactions. Most are proteins with a pocket that fits one or a few kinds of molecule. When sugar lands in it, two parts of the pocket go to work. One hands the bond between the rings a hydrogen atom, the other pulls on a ring, and the bond lets go. The enzyme comes out unchanged and takes the next one.",
    meet: [
      ["Chocolates with a runny middle", "The filling goes in as a firm paste with a little of this enzyme mixed in. Over a week or two it splits the sugar, and the middle turns to syrup inside the shell."],
      ["Honey", "Nectar is mostly water, with ordinary sugar in it. Bees add an enzyme that splits the sugar into its two halves, so honey can hold more sugar in less water and keep for years."],
      ["Milk that tastes sweeter", "Lactose-free milk is milk with the enzyme for milk sugar added. The two halves taste sweeter than the whole, so it seems sugared when no sugar was put in."],
      ["Washing powder", "The enzymes in it cut up egg, starch and grease. They work in cool water, so the wash needs less heat."],
    ],
    number: ["440 years", "for half of some sugar to come apart by itself in water at 25 °C."],
    wrong: ["The pocket is a lock and the sugar is its key.", "A lock that fitted the sugar perfectly would only keep it. The pocket fits the sugar best when it is halfway to breaking."],
    about: { name: "Enzyme", wiki: "https://en.wikipedia.org/wiki/Enzyme" }, see: ["cells/protein-folding", "chemistry/catalyst", "chemistry/reaction-rate", "cooking/fermentation"],
  },
};
/** How far a passing water has pushed the ring, 0 to 1: a quick shove and a slower swing back. */
const knock = (t) => { const u = ((t + 0.35) / 3.2) % 1; return u < 0.35 ? phase(u, 0.24, 0.35) : 1 - phase(u, 0.38, 0.75); };
/** Where the six-sided ring would have to be for the bond to break. */
function ghost(g, look, w, a) {
  const c = Math.cos(w.rot), s = Math.sin(w.rot), x = SIX[0] + PULL[0], y = SIX[1] + PULL[1], o = [w.at[0] + x * c - y * s, w.at[1] + x * s + y * c];
  g.with({ alpha: phase(a, 0.35, 1) }, () => { g.poly(range(6, (i) => [o[0] + 6 * Math.cos((i / 6) * TAU + w.rot - BEND), o[1] + 6 * Math.sin((i / 6) * TAU + w.rot - BEND)]), { stroke: look.stain, width: 2.4, dash: [7, 6] }); });
}
/** Water around the first sugar, in the close-ups. One of them comes up from below and knocks the six-sided ring. */
function bath(g, look, env, s, t) {
  const c = [SLOT[0][0], SLOT[0][1]], out = (1 - phase(s.wet, 0, 1)) * 130;
  for (let i = 1; i < 60; i++) {
    const a = i * 2.39996 + 0.12 * Math.sin(t * 0.7 + i), r = 13 + 8.4 * Math.sqrt(i) + 1.2 * Math.sin(t * 0.9 + i * 2) + out * (0.5 + hash(i, 4)), x = r * 1.12 * Math.cos(a), y = r * 0.92 * Math.sin(a), h = (13 + 8.4 * Math.sqrt(i)) * 1.12 * Math.cos(i * 2.39996);
    // on a wide screen the water keeps clear of the words: whatever lives on that side drifts off the page
    const push = env.tall ? 0 : h > 31 ? 90 * phase(s.dr, 0, 1) : h < -24 ? -90 * phase(s.dl, 0, 1) : 0, at = [c[0] + x + push, c[1] + y]; if (WALL(at) < 8) continue;
    water(g, look, { at, rot: hash(i, 3) * 6 + 0.5 * Math.sin(t * 0.8 + i), scale: 0.8 });
  }
  if (s.hit > 0.01) { const u = ((t + 0.35) / 3.2) % 1, d = u < 0.35 ? 12.6 + 46 * (1 - u / 0.35) : 12.6 + 60 * (u - 0.35), a = SLOT[0][2] - Math.PI + 1.05 - 0.26 * knock(t), q = [c[0] - D * Math.cos(SLOT[0][2]), c[1] - D * Math.sin(SLOT[0][2])]; water(g, look, { at: [q[0] + (d + (1 - s.hit) * 60) * Math.cos(a), q[1] + 2.4 * knock(t) + (d + (1 - s.hit) * 60) * Math.sin(a)], rot: a + Math.PI * 0.1 + u * 2, scale: 0.86 }); }
}
