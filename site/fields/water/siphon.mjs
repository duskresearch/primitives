import { TAU, add, along, clamp, cubic, hash, length, lerp, part, phase, range, through, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { earth, offset, pan, round, turned, wall, water, wave } from "./parts.mjs";

// A garden pool with its surface at y = 0, a wall, and a bucket on a rope. s.low is the surface of the water in the bucket.
// The hose never changes length, so raising the bucket pushes its arch higher.
const XA = -112, XB = 160, RX = (XB - XA) / 2, RY = 122, CX = (XA + XB) / 2, IN = 118, DIP = 46, LOW = 215, SHOULDER = -46, BORE = 21, SKIN = 4.5;
const FLOOR = 196, YARD = 344, BC = 203, FAST = 5, STEP = 36;
const shoulder = (low) => SHOULDER + (low - LOW) / 2;
const hosePath = (low) => { const c = shoulder(low); return [[XA, IN], ...range(9, (i) => [XA, lerp(IN, c, (i + 1) / 10)]), ...range(49, (i) => { const a = Math.PI + (i / 48) * Math.PI; return [CX + RX * Math.cos(a), c + RY * Math.sin(a)]; }), ...range(9, (i) => [XB, lerp(c, low + DIP, (i + 1) / 10)]), [XB, low + DIP]]; };

export default {
  ask: "How does water climb over a wall with no pump?",
  live: true, still: 7,
  opening: { low: LOW, prime: 1, extra: 0, level: 0, air: 0 },
  frame: [-330, -200, 610, 560], tall: [-215, -230, 510, 600],
  title: { room: [0, 0.02, 1, 0.76], frame: [-420, -222, 740, 572], tall: [-200, -225, 480, 590], at: "bl" },
  beats: [
    { say: "A hose runs from a garden pool, over the wall and down to a bucket. It is full of air, and the water stays where it is.", at: "bl", room: [0, 0.03, 1, 0.84], set: { prime: 0 }, frame: [-330, -222, 620, 580], tall: [-200, -215, 480, 570] },
    { say: "Draw the air out at the low end and water follows it over the wall. From then on it runs by itself.", at: "r", set: { prime: 1 }, frame: [-60, -190, 350, 520], tall: [-150, -200, 440, 520] },
    { say: "At the top, the water hangs down both sides, like a rope over a branch. Down to the pool line both sides weigh the same, but one hangs lower.", at: "l", set: { level: 1 }, frame: [-128, -182, 310, 132], tall: [-142, -200, 318, 250] },
    { say: "The red water falls, and the rest has to follow.", size: "l", at: "r", set: { extra: 1, level: 1 }, frame: [-160, -185, 450, 470], tall: [-160, -200, 450, 500] },
    { say: "The water can't snap like a thread. Air presses on the pool, 10 metric tons on every square meter, and pushes water up the hose before a gap can open.", at: "tl", room: [0, 0.37, 1, 1], set: { extra: 1, air: 1 }, frame: [-362, -60, 290, 176], tall: [-240, -150, 230, 280] },
    { say: "Lift the bucket until its water is level with the pool. No red is left on either side, so nothing falls and the flow stops.", at: "r", set: { extra: 1, level: 1, low: 0 }, frame: [-200, -300, 500, 520], tall: [-190, -300, 485, 520] },
  ],
  play: { say: "Move the bucket until the water runs backward, out of the bucket and into the pool.", at: "r", set: { extra: 1, level: 1, low: 130 }, frame: [-250, -345, 550, 710], tall: [-190, -345, 485, 690] },
  handles: [{ key: "low", min: -95, max: LOW, label: "Depth of the bucket's water below the pool, in centimeters", value: ({ low }) => { const d = Math.round(Math.abs(low)); return d < 1 ? "The bucket's water is level with the pool. Nothing flows." : `The bucket's water is ${d} centimeters ${low > 0 ? "below" : "above"} the pool. Water runs ${low > 0 ? "over the wall into the bucket" : "back into the pool"}.`; }, from: 7, at: (s) => [BC + 74, s.low + 6] }],
  draw(g, s, env) {
    const { look, view, t, px } = env, low = s.low, pts = hosePath(low), L = length(pts), [x0, , x1, y1] = view;
    // how fast it runs: Torricelli again, from the drop between the two surfaces. The sign says which way.
    const run = Math.sign(low) * Math.sqrt(Math.abs(low) / LOW) * part(s.prime, 0.85, 1);
    // ---- the garden at night
    moon(g, look); reeds(g, look, t);
    const by = Math.max(y1, YARD + 60) + 40, bx = Math.max(x1, 500) + 30, lx = Math.min(x0, -700) - 30;
    earth(g, look, [[lx, FLOOR + 20], [20, FLOOR + 20], [20, YARD], [bx, YARD], [bx, by], [lx, by]], { stones: 60 });
    g.line([[44, YARD], [bx, YARD]], { stroke: mix(look.ground, look.timber, 0.35), thick: 3.4 }); grass(g, look, bx);
    g.shadow([BC + 6, YARD + 2], lerp(50, 92, clamp((low + 95) / 310)), 6, 0.5);
    // ---- the pool
    water(g, look, [lx, 0, 2, FLOOR], { level: 0, t, amp: 1.7, over: 380 });
    pool(g, look, t, lx); wall(g, look, [lx, FLOOR, 46, FLOOR + 24]); wall(g, look, [-16, YARD + 14, 62, YARD + 40]); wall(g, look, [0, -46, 46, YARD + 14]);
    const stone = shade(look.porcelain, -0.04); g.rect(-10, -61, 66, 16, { r: 3, fill: g.linear([0, -61], [0, -45], [[0, shade(stone, 0.4)], [0.35, stone], [1, shade(stone, -0.3)]]), stroke: look.edge, width: 1.4 }).line([[-1, -44], [47, -44]], { stroke: look.shadow, thick: 2.4, alpha: 0.4 });
    // ---- the bucket, and the hose with its foot in it
    bucket(g, look, low, t, () => {
      hose(g, look, pts, L, s, low, run, t, px);
    });
    // ---- the line of the pool's surface, carried across
    if (s.level > 0) g.line([[-6, 0], [lerp(-6, BC + 96, s.level), 0]], { stroke: look.ink, width: 1.7, dash: [6, 5], cap: "butt" });
    // ---- the air, pressing equally on every bit of the surface
    if (s.air > 0) {
      for (let i = 0; i < 17; i++) { const x = -20 - i * 29, u = phase(s.air, 0.25 + 0.02 * Math.abs(i - 3), 0.62 + 0.02 * Math.abs(i - 3)); if (u <= 0 || Math.abs(x - XA) < 19) continue; const y = -5 + wave(x, t, 1.7) - 16 * (1 - u); g.arrow([x, y - 44], [x, y], { stroke: look.ink, width: 3, head: 12, alpha: u }); }
      const u = phase(s.air, 0.55, 1); if (u > 0) g.arrow([XA, 42], [XA, lerp(38, -42, u)], { stroke: look.foam, width: 4, head: 15, alpha: part(u, 0, 0.25) });
    }
  },
  notes: {
    answer: "A siphon runs because the water in the bucket stands lower than the water in the pool. On the low side a column of water hangs below the pool's surface. That column falls, and air pressing on the pool pushes more water up the short side to follow it. It needs no pump, only a full hose.",
    meet: [["An American toilet", "The bend behind the bowl fills with water and becomes a siphon. The gurgle at the end is air getting in and breaking it. Most toilets in Europe have no siphon. The water pushes everything out."], ["Cleaning an aquarium", "A hose over the rim empties the tank into a bucket and carries the dirt from the gravel with it. Start it with a hand pump, not your mouth, because tank water carries germs."], ["Watering a field", "Farmers lay short curved pipes over the bank of a ditch. Each one runs all day and needs no gate in the bank."], ["The greedy cup", "A cup named after Pythagoras hides a siphon in its stem. Fill it past a line and it empties itself completely."]],
    number: ["10 m", "About as high as ordinary water can climb above the pool in a siphon at sea level. The air can't push it any higher, and the column breaks."],
    wrong: ["Air pushes harder on the high pool than on the low bucket.", "It pushes almost equally on both. The air keeps the hose full, and the water runs from the higher surface to the lower one."],
    about: { name: "Siphon", wiki: "https://en.wikipedia.org/wiki/Siphon" }, see: ["objects/toilet", "water/communicating-vessels", "water/lift-pump"],
  },
};

function hose(g, look, pts, L, s, low, run, t, px) {
  const pale = mix(look.water, look.foam, 0.5), W = BORE + 2 * SKIN, cap = "butt", rise = IN / L;
  g.line(pts, { stroke: look.edge, thick: W + 2.6 * px, cap }).line(pts, { stroke: mix(pale, look.ground, 0.28), thick: W, cap }).line(offset(pts, -(BORE + SKIN) / 2), { stroke: shade(pale, 0.4), thick: SKIN * 0.5, cap }).line(offset(pts, (BORE + SKIN) / 2), { stroke: mix(pale, look.ground, 0.55), thick: SKIN * 0.5, cap }).line(pts, { stroke: look.edge, thick: BORE + 1.6 * px, cap }).line(pts, { stroke: mix(look.ground, look.edge, 0.5), thick: BORE, cap });
  // water: up to the pool's level on its own, then all the way over once the air is drawn out
  const front = lerp(rise, 1, s.prime), wet = upto(pts, front), blue = g.linear([0, -200], [0, 330], [[0, shade(look.water, 0.16)], [0.4, look.water], [1, mix(look.water, look.deep, 0.75)]]);
  g.line(wet, { stroke: blue, thick: BORE, cap });
  g.line([[XB, low], [XB, low + DIP]], { stroke: blue, thick: BORE, cap });
  if (s.prime < 1) { const q = along(pts, front), n = [-q.dir[1], q.dir[0]]; g.line([add(q.p, n, -BORE / 2), add(q.p, n, BORE / 2)], { stroke: look.foam, thick: 2.2, cap }); if (s.prime < 0.6) g.line([[XB - BORE / 2, low], [XB + BORE / 2, low]], { stroke: look.foam, thick: 2, cap }); }
  // the part with nothing across from it to balance it
  if (s.extra > 0) { const x = low > 0 ? XB : XA, a = Math.min(0, low), b = Math.max(0, low), e = low > 0 ? lerp(a, b, phase(s.extra, 0.2, 1)) : lerp(b, a, phase(s.extra, 0.2, 1)), from = low > 0 ? a : b; if (Math.abs(e - from) > 0.3) g.line([[x, from], [x, e]], { stroke: g.linear([x - BORE / 2, 0], [x + BORE / 2, 0], [[0, shade(look.dye, -0.12)], [0.3, shade(look.dye, 0.2)], [0.6, look.dye], [1, shade(look.dye, -0.32)]]), thick: BORE, cap }); }
  g.line(offset(wet, -BORE * 0.3), { stroke: look.foam, thick: 1.6, alpha: 0.4, cap });
  // streaks: two neighboring speeds, one fading into the next, so a change of speed never makes them jump
  const v = Math.abs(run) * FAST, k = Math.floor(v), dir = Math.sign(run);
  for (const [j, w] of [[k, 1 - (v - k)], [k + 1, v - k]]) if (j > 0 && w > 0.01) for (const [d, dash, a, seed] of [[-0.2, [20, 38, 9, 30], 0.75, 0], [0.08, [30, 48, 13, 26], 0.85, 31], [0.3, [14, 32, 24, 45], 0.6, 57]]) g.line(offset(pts, d * BORE), { stroke: look.foam, thick: 1.5, alpha: a * w, dash, dashAt: -t * j * STEP * dir - seed, cap });
  g.line([offset(pts, -BORE * 0.27).slice(12, 40)], { stroke: look.foam, thick: 2.6, alpha: 0.3 });
  // a brass strainer keeps the fish out
  turned(g, look, [[12, -9], [17, -8], [17, 0], [15, 1], [17, 22], [14, 27], [6, 29]], look.brass, { at: [XA, IN] }); g.line(range(5, (i) => { const x = XA - 11 + i * 5.5; return [[x, IN + 6], [x + (i - 2) * 0.5, IN + 20]]; }), { stroke: look.edge, thick: 1.8, alpha: 0.85 });
}

function bucket(g, look, low, t, inside) {
  const top = low - 42, bot = low + 84, W = look.timber, at = (k, y) => BC + k * lerp(76, 60, (y - top) / (bot - top)), ring = [BC, top - 86], A = [[at(-1, top), top], [at(-1, bot), bot], [at(1, bot), bot], [at(1, top), top]];
  g.cord([[BC, ring[1] - 1400], [BC, ring[1] - 8]], 6, mix(W, look.porcelain, 0.45), { twist: 9 });
  g.line(range(25, (i) => { const u = (i / 24) * 2 - 1; return [BC + u * 80, ring[1] + 92 * Math.abs(u) ** 2.2 + 4]; }), { stroke: look.edge, thick: 5.6 + 2 * g.px }).line(range(25, (i) => { const u = (i / 24) * 2 - 1; return [BC + u * 80, ring[1] + 92 * Math.abs(u) ** 2.2 + 4]; }), { stroke: look.iron, thick: 5.6 }).line(range(25, (i) => { const u = (i / 24) * 2 - 1; return [BC + u * 79 - 0.8, ring[1] + 92 * Math.abs(u) ** 2.2 + 2.8]; }), { stroke: shade(look.iron, 0.45), thick: 1.4 });
  g.circle([BC, ring[1]], 7, { stroke: look.edge, thick: 6 }).circle([BC, ring[1]], 7, { stroke: look.iron, thick: 3.8 });
  // the far staves, seen inside above the water
  g.poly(A, { fill: shade(W, -0.48) }); for (let i = 0; i < 8; i++) { const a = -Math.cos((i / 8) * Math.PI), b = -Math.cos(((i + 1) / 8) * Math.PI); g.poly([[at(a, top), top], [at(b, top), top], [at(b, bot), bot], [at(a, bot), bot]], { fill: shade(W, -0.4 + hash(i, 31) * 0.12), stroke: look.edge, width: 0.8 }); }
  water(g, look, A, { level: low, t, amp: 1.1, from: low - 40, over: 330, alpha: 0.95 });
  inside();
  pan(g, look, A, { wall: 12, color: W, lip: false, back: false });
  for (const y of [top + 24, bot - 22]) for (const k of [-1, 1]) g.poly([[at(k, y - 6) + k * 12, y - 6], [at(k, y - 6) + k * 16.5, y - 6], [at(k, y + 6) + k * 16.5, y + 6], [at(k, y + 6) + k * 12, y + 6]], { fill: shade(look.iron, k < 0 ? 0.3 : -0.1), stroke: look.edge, width: 1.1 });
  for (const k of [-1, 1]) { const p = [at(k, top) + k * 6, top + 1]; g.circle(p, 6.5, { fill: round(g, add(p, [-6, -4]), add(p, [6, 4]), look.iron), stroke: look.edge, width: 1.1 }).circle(p, 2, { fill: look.edge }); }
}

function moon(g, look) { const c = [28, -106], r = 25; g.glow(c, 105, look.foam, 0.24).circle(c, r, { fill: g.radial(c, r, [[0, shade(look.porcelain, 0.3)], [0.75, look.porcelain], [1, shade(look.porcelain, -0.12)]], add(c, [-9, -10])) }); for (const [x, y, k] of [[-7, -5, 6], [6, 4, 7.4], [-5, 11, 3.6], [11, -9, 3.6], [1, -15, 3]]) g.ellipse(add(c, [x, y]), k, k * 0.86, { fill: shade(look.porcelain, -0.14), alpha: 0.55 }); }

function reeds(g, look, t) {
  const c = mix(look.deep, look.ground, 0.35);
  for (let i = 0; i < 26; i++) { const x = -826 + i * 13 + hash(i, 41) * 10, h = 60 + hash(i, 42) * 105, b = (hash(i, 43) - 0.5) * 44 + Math.sin(t * 0.5 + i * 0.7) * 3, stem = cubic([x, 6], [x, -h * 0.4], [x + b * 0.4, -h * 0.8], [x + b, -h], 12); if (x > -478) continue; g.line(stem, { stroke: shade(c, 0.06 + hash(i, 44) * 0.16), thick: 3.2, cap: "round" }); if (i % 3 === 0) g.line(stem.slice(-4, -1), { stroke: shade(look.timber, -0.3), thick: 8, cap: "round" }); }
}

function grass(g, look, bx) { for (let i = 0; i < 90; i++) { const x = 52 + i * 8 + hash(i, 51) * 6; if (x > bx) break; const h = 5 + hash(i, 52) * 11, b = (hash(i, 53) - 0.5) * 9; g.line([[x, YARD + 1], [x + b * 0.3, YARD - h * 0.6], [x + b, YARD - h]], { stroke: mix(look.deep, look.ground, 0.2 + 0.4 * hash(i, 54)), thick: 1.7, cap: "round" }); } }

function pool(g, look, t, lx) {
  // pebbles on the floor, a water plant, two carp and the lily pads
  for (let i = 0; i < 70; i++) { const x = -8 - i * 9.5 - hash(i, 61) * 6; if (x < lx) break; const r = 4 + hash(i, 62) * 6; g.ellipse([x, FLOOR - r * 0.35], r * 1.3, r * 0.8, { fill: mix(look.deep, [look.porcelain, look.iron, look.timber][i % 3], 0.3 + 0.2 * hash(i, 63)), stroke: look.edge, width: 0.8, alpha: 0.95 }); }
  for (const [x, n] of [[-212, 5], [-40, 4], [-420, 6]]) for (let i = 0; i < n; i++) { const h = 50 + hash(x + i, 64) * 62, q = range(16, (k) => { const u = k / 15; return [x + (i - n / 2) * 8 + Math.sin(u * 5 + t * 0.7 + i) * 7 * u, FLOOR - u * h]; }); g.line(q, { stroke: mix(look.deep, look.edge, 0.32), thick: 4, cap: "round" }); }
  carp(g, look, [-285 + 80 * Math.sin(t * 0.16 - 0.9), 128 + 5 * Math.sin(t * 0.5)], Math.cos(t * 0.16 - 0.9), 1, t, look.brass);
  carp(g, look, [-315 + 120 * Math.sin(t * 0.12 + 3.6), 70 + 5 * Math.sin(t * 0.43 + 1)], Math.cos(t * 0.12 + 3.6), 0.72, t + 1.3, shade(look.porcelain, -0.1));
  for (const [x, r, bloom] of [[-196, 34, 1], [-268, 25, 0], [-346, 38, 0], [-452, 30, 1]]) { const y = wave(x, t, 1.7), tilt = (wave(x + 9, t, 1.7) - wave(x - 9, t, 1.7)) / 18; g.line(cubic([x, y + 2], [x + 12, 60], [x - 16, 120], [x - 4, FLOOR - 4], 16), { stroke: mix(look.deep, look.edge, 0.25), thick: 2.2 }); g.with({ at: [x, y - 1.5], rot: tilt }, () => { g.ellipse([0, 0], r, 4.4, { fill: g.linear([0, -4], [0, 4], [[0, mix(look.water, look.brass, 0.42)], [0.55, mix(look.deep, look.brass, 0.32)], [1, look.deep]]), stroke: look.edge, width: 1.2 }); if (bloom) for (const [a, l] of [[-1.25, 15], [1.25, 15], [-0.82, 19], [0.82, 19], [-0.4, 22], [0.4, 22], [0, 23]]) g.with({ at: [r * 0.2, -3], rot: a }, () => g.poly(through([[0, 0], [-4.6, -l * 0.5], [0, -l], [4.6, -l * 0.5]], 6, true), { fill: g.linear([0, 0], [0, -l], [[0, shade(look.porcelain, -0.22)], [1, shade(look.porcelain, 0.4)]]), stroke: look.edge, width: 0.9 })); }); }
}

/** A carp from the side. It turns by swinging through its narrow view. */
function carp(g, look, at, way, k, t, color) {
  const f = clamp(way * 5, -1, 1), sx = Math.sign(f || 1) * Math.max(0.2, Math.abs(f)), sway = Math.sin(t * 4), body = through([[46, 1], [30, -11], [4, -16], [-24, -9], [-42, -3], [-42, 4], [-22, 9], [4, 14], [30, 9]], 8, true);
  g.with({ at, scale: [sx * k, k] }, () => {
    const fin = shade(color, -0.18), o = { fill: fin, stroke: look.edge, width: 0.9 };
    g.poly(through([[-39, 0], [-54, -13 + sway * 3], [-68 + sway * 2, -17], [-58, 0 + sway * 2], [-67 + sway * 2, 16], [-53, 11 + sway * 2]], 6, true), o).poly([[14, -14], [2, -26], [-14, -21], [-18, -10]], o).poly([[8, 11], [-4, 23 + sway * 2], [-10, 12]], o);
    g.poly(body, { fill: g.linear([0, -16], [0, 14], [[0, shade(color, -0.12)], [0.35, shade(color, 0.22)], [1, shade(color, 0.42)]]), stroke: look.edge, width: 1.3 });
    g.with({ clip: body }, () => { for (const [x, y, r] of [[12, -12, 13], [-18, -9, 12], [36, -9, 8]]) g.ellipse([x, y], r, r * 0.75, { fill: shade(color, -0.36), alpha: 0.75 }); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) g.arc([20 - i * 6.4 - (j % 2) * 3.2, -8 + j * 5.2], 3.4, Math.PI * 0.6, Math.PI * 1.4, { stroke: shade(color, -0.45), width: 0.7, alpha: 0.55 }); });
    g.line(range(8, (i) => [28 - Math.sin((i / 7) * Math.PI) * -3, -9 + i * 2.4]), { stroke: look.edge, width: 1, alpha: 0.8 }).circle([37, -3], 2.5, { fill: look.porcelain, stroke: look.edge, width: 0.8 }).circle([37.6, -3], 1.3, { fill: look.edge }).poly([[20, 5], [9, 14 + sway * 2], [13, 4]], o);
  });
}
