import { clamp, hash, lerp, mod, phase, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { space, add3 } from "../../engine/solid.mjs";
import { dive, holdLeaf, leafShape, onLeaf, plant, plantAt, sunlight } from "./parts.mjs";

// One shoot with eight leaves, in the units of the field (10 to the millimeter). The page follows its tip: the tip is always at 0,0.
const LEAVES = 8, AGE = 12.4, SIX = -Math.PI / 2; // leaf 6 always points the same way, and the turn swings all the others around it
const shoot = (T) => plantAt({ age: AGE, count: LEAVES, gap: 430, base: 620, leafMax: 2300, thick: 1.5, turn: rad(T), from: SIX - 6 * rad(T), sizes: (i) => 1 - 0.02 * i });
const stub = { look: {}, px: 7, ctx: {} };
const room = (g, s, Q) => space(g, { yaw: s.yaw, pitch: s.pitch, at: [0, Q.tip[2] * Math.cos(rad(s.pitch))] });

// how much of every leaf still sees the sky, with the sun overhead: spots on each leaf, tested against the outlines of the leaves above
const RIM = leafShape.filter((_, i) => i % 5 === 0), SPOTS = range(11, (i) => range(9, (j) => [0.04 + i * 0.09, -0.36 + j * 0.09])).flat().filter(onLeaf);
const within = (p, r) => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) on = !on; } return on; };
function daylight(w, nodes) {
  const all = nodes.map((n) => { const { m3 } = holdLeaf(w, n).map; return { rim: RIM.map(([u, v]) => m3(u, v)), spots: SPOTS.map(([u, v]) => m3(u, v)) }; });
  return all.map((l, i) => l.spots.filter((p) => !all.slice(i + 1).some((q) => within(p, q.rim))).length / l.spots.length);
}

// The growing tip from above. A new bump starts on a ring of radius R0 and everything moves outward, e^STEP farther with each new one.
// Every bump soaks up the signal around it. Given the older ones, the best place left on the ring is 137 degrees on from the last.
const R0 = 22, STEP = 0.12, BUMPS = 13, out = (a) => R0 * Math.exp(STEP * a), wide = (a) => 0.49 * out(a) * smooth(clamp(a / 2.3));
const bumps = (s, spin) => range(BUMPS + Math.ceil(s.step), (k) => { const a = BUMPS + s.step - k, az = SIX + (2 + k) * rad(s.turn), t = spin - az, r = out(a); return { k, a, t, p: [Math.cos(t) * r, Math.sin(t) * r], q: wide(a) }; }).filter((b) => b.a > 0);
const crowd = (p, all) => { let u = 0; for (const b of all) u += smooth(clamp(b.a / 1.1)) * (R0 / Math.max(3, Math.hypot(p[0] - b.p[0], p[1] - b.p[1]))) ** 3; return u; };
// the skin of the tip: a honeycomb with every seed a little out of place
const CELL = 2.2, spot = (i, j) => { const n = i * 131 + j * 977; return [(i + j / 2 + 0.62 * (hash(n, 1) - 0.5)) * CELL, (j * 0.866 + 0.62 * (hash(n, 2) - 0.5)) * CELL]; }, mid3 = (a, b, c) => [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
const SKIN = range(57, (j) => range(65, (i) => { const y = j - 28, x = i - 32 - Math.round(y / 2), c = spot(x, y); if (Math.hypot(...c) > R0 * 2.35) return null; const r = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].map(([a, b]) => spot(x + a, y + b)); return { c, ring: r.map((q, k) => mid3(c, q, r[(k + 1) % 6])) }; })).flat().filter(Boolean);

function growingTip(g, look, s, spin, near) {
  const all = bumps(s, spin), far = out(BUMPS + 1.6), L = [-0.6, -0.8];
  g.circle([4, 6], far * 1.12, { fill: alpha(look.shadow, 0.35) });
  g.circle([0, 0], far, { fill: g.radial([-far * 0.12, -far * 0.16], far * 1.1, [[0, shade(look.stem, 0.1)], [0.35, mix(mix(look.stem, look.leaf, 0.4), look.ground, 0.5 * near)], [1, mix(shade(look.leaf, -0.5), look.ground, 0.7 * near)]]), stroke: look.edge, width: 1.3 });
  if (near > 0.01) {
    const best = Math.min(...range(72, (i) => crowd([Math.cos((i / 72) * TAU) * R0, Math.sin((i / 72) * TAU) * R0], all)));
    g.with({ alpha: near }, () => {
      for (const c of SKIN) {
        const d = Math.hypot(...c.c), ring = smooth(clamp((d - R0 * 0.42) / (R0 * 0.42))) * (1 - smooth(clamp((d - R0 * 1.12) / (R0 * 0.9)))), k = s.signal * ring * smooth(clamp((best * 2.5 - crowd(c.c, all)) / (best * 1.7)));
        const base = shade(mix(look.stem, look.leaf, 0.25 + 0.4 * smooth(clamp(d / (R0 * 2)))), 0.1 - 0.16 * ((c.c[0] + c.c[1]) / (R0 * 3)) + 0.05 * (hash(c.c[0] * 31 | 0, 5) - 0.5));
        g.poly(c.ring, { fill: k > 0.02 ? ramp([base, mix(base, look.root, 0.7), look.root, look.root, mix(look.root, look.coral, 0.75), look.coral], k) : base, stroke: mix(look.leaf, look.edge, 0.45), width: 0.8 });
      }
    });
  }
  for (const { a, t, p, q, k } of all) {
    if (q < 0.15) continue; const sunk = near * smooth((a - 5.2) / 3.2), dim = 1 - 0.72 * sunk, rim = mix(look.edge, look.ground, 0.6 * sunk); const old = smooth((a - 4) / 8), c = mix(mix(mix(look.coral, look.stem, smooth((a - 0.9) / 1.9)), look.leaf, 0.75 * smooth((a - 4) / 9)), look.ground, 0.9 * sunk); // the older ones sink into the dark
    const lx = L[0] * Math.cos(t) + L[1] * Math.sin(t), ly = -L[0] * Math.sin(t) + L[1] * Math.cos(t); // where the light is, seen from the bump
    // a young leaf folds in over the tip: round at first, then wide at its foot with a point that leans toward the middle
    const ring = range(40, (i) => { const f = (i / 40) * TAU, co = Math.cos(f), si = Math.sin(f), inn = Math.max(0, -co); return [co * q * (co > 0 ? 0.9 : 0.95 + 0.62 * old * inn ** 3), si * q * (1.08 + 0.14 * old) * (1 - 0.42 * old * inn)]; });
    g.with({ at: p, rot: t }, () => {
      g.with({ at: [-lx * q * 0.16, -ly * q * 0.16] }, () => g.poly(ring.map((e) => [e[0] * 1.07, e[1] * 1.07]), { fill: alpha(look.shadow, 0.42) }));
      if (a > 3.5 && near > 0.01) g.line(range(22, (i) => { const f = (i / 21 - 0.5) * 3.9 + Math.PI, e = ring[Math.floor(mod(f / TAU, 1) * 40)], l = 1.09 + 0.16 * hash(i + k * 40, 7); return [e, [e[0] * l + 0.3 * (hash(i, 8) - 0.5), e[1] * l]]; }), { stroke: shade(c, 0.35), width: 0.9, alpha: 0.7 * near * old * (1 - 0.8 * sunk) });
      g.poly(ring, { fill: g.radial([lx * q * 0.42, ly * q * 0.42], q * 1.75, [[0, shade(c, 0.4 * dim)], [0.35, shade(c, 0.08 * dim)], [0.75, shade(c, -0.24 * dim)], [1, shade(c, -0.42 * dim)]]), stroke: rim, width: 1.2 });
      // its skin, cell by cell, wrapped over the bump
      if (near > 0.3 && a < 9.5) g.with({ clip: ring }, () => { const e = 0.9 + 0.045 * a, R = q * 1.24, wrap = ([x, y]) => { const d = Math.hypot(x, y) * e, f = d < 0.01 ? 1 : (q * 1.1 * Math.sin(Math.min(1, d / R) * Math.PI / 2)) / (d / e); return [x * f, y * f * (1.08 + 0.14 * old)]; }; g.line(SKIN.filter((h) => Math.hypot(...h.c) * e < R * 1.02).map((h) => { const v = h.ring.map(wrap); return [v[0], v[1], v[2], v[3]]; }), { stroke: shade(c, -0.5), width: 0.7, alpha: 0.42 * near }); });
      if (old > 0.05) g.line([[q * 0.8, 0], [-q * (0.72 + 0.6 * old), 0]], { stroke: shade(c, 0.38), width: 1.3, alpha: old * dim }).line([1, -1].map((e) => [[q * 0.5, e * q * 0.35], [-q * 0.1, e * q * 0.62]]), { stroke: shade(c, 0.3), width: 0.8, alpha: 0.6 * old });
    });
  }
}

export default {
  even: true, // this page keeps the tip in view by itself while the camera zooms
  ask: "How does a plant keep its leaves out of each other's shade?",
  opening: { turn: 137.5, pitch: 89, yaw: 0, arc: 0, signal: 0, step: 0, sink: 0, sun: 0, count: 0, west: 0, east: 0 },
  frame: [-2900, -2900, 5800, 5800], tall: [-2700, -2950, 5400, 6000],
  title: { set: { pitch: 66 }, frame: [-2000, -1300, 3300, 2700], tall: [-1900, -2300, 3800, 4200], at: "bl", room: [0.53, 0.04, 1.09, 1] },
  beats: [
    { say: "A sunflower makes its leaves one at a time, at its tip. These are its newest eight. From the side they seem to point anywhere.", at: "r", set: { pitch: 9, yaw: 28 }, frame: [-2700, -700, 5400, 3700], tall: [-1900, -850, 3800, 3900] },
    { say: "From above there is a rule. Each leaf stands the same turn on from the one before it, about 137.5 degrees.", at: "l", set: { arc: 1, count: 1 }, frame: [-2800, -3000, 5600, 5800], tall: [-2150, -2500, 4300, 5200] },
    { say: "Suppose the turn were a quarter of a circle. The fifth leaf would sit right above the first, and eight leaves would look like four.", at: "l", set: { turn: 90, arc: 1, count: 1 } },
    { say: "Underneath, the covered leaves would sit in the dark.", size: "l", at: "r", set: { turn: 90, pitch: 17, yaw: -14, sun: 1 }, frame: [-150, -900, 2900, 2500], tall: [100, -900, 2300, 2900] },
    { say: "Any simple part of a circle soon comes back to where it began. This turn never does, so no leaf ends up straight above another.", at: "r", set: { pitch: 52, yaw: 24 }, frame: [-1950, -2050, 4900, 4400], tall: [-2150, -2100, 4300, 4700] },
    { say: "The plant measures nothing. At its tip, leaves begin as bumps no bigger than a grain of sand. Each bump soaks up a growth signal from the skin around it.", at: "l", set: { signal: 1, sink: 1, west: 1 }, frame: [-82, -66, 164, 132], tall: [-62, -80, 124, 150] },
    { say: "So the next bump can only rise where the signal is left, in the widest gap between the others.", at: "r", set: { signal: 1, sink: 1, step: 1, east: 1 }, frame: [-26, -36, 84, 68], tall: [-36, -48, 72, 92] },
    { say: "Gap after gap, that comes to 137.5 degrees. Every leaf starts where the others are not, and grows up into light they leave free.", at: "l", set: { step: 3, sink: 0, yaw: -9 }, frame: [-2050, -1500, 3150, 3000], tall: [-1400, -1700, 2800, 3300], room: [0.35, 0.04, 1, 1] },
  ],
  play: { say: "This turn is a third of a circle, and five of the eight leaves are hidden. Swing the top leaf until you can count all eight.", at: "l", set: { turn: 120, arc: 1, step: 0, yaw: 0, count: 1 }, frame: [-2800, -3000, 5600, 5800], tall: [-2150, -2500, 4300, 5200] },
  handles: [{ key: "turn", min: 60, max: 180, label: "Turn from one leaf to the next, in degrees", from: 9,
    value: (s) => { const Q = shoot(s.turn), n = daylight(room(stub, s, Q), Q.nodes).filter((v) => v > 0.35).length; return `${Number(s.turn.toFixed(1))} degrees from leaf to leaf, ${n} of 8 leaves in sight`; },
    at: (s) => { const Q = shoot(s.turn), w = room(stub, s, Q); return holdLeaf(w, Q.nodes[7]).map(0.8, 0); },
    drag: (p, s) => { const t = mod((-Math.atan2(p[1], p[0]) - SIX) * (180 / Math.PI), 360); return clamp(t > 290 ? 60 : t, 60, 180); } }],
  strip: [0, 3, 6, 7],
  draw(g, s, env) {
    const { look } = env, go = dive(this, env), T = s.turn, Q = shoot(T), up = Math.sin(rad(s.pitch));
    g.with({ at: go.by }, () => {
      if (s.sun > 0) sunlight(g, look, { from: [-300, -2300], to: [1500, 1700], wide: 2600, strength: 0.75 * s.sun, shafts: 7 });
      const w = room(g, s, Q), lit = daylight(w, Q.nodes);
      // every leaf darkens by the share of it that the leaves above cover, and drops a shadow on them
      plant(w, look, Q, { hairs: 0.7, tip: up > 0.8 ? 0 : 1, leafStyle: (n) => { const k = 1 - lit[n.i]; return { fog: clamp(0.8 * k ** 0.8 + 0.72 * s.sink * (1 - 0.6 * k), 0, 0.88), color: mix(look.leaf, look.stem, 0.16 * (1 - k)) }; } });
      if (up > 0.5 && s.sink < 1) for (const n of Q.nodes) { const m = n.map, a = 0.5 * smooth((up - 0.5) / 0.4) * (1 - s.sink), p = m.m3(0.4, 0); w.paint(add3(p, [0, 0, -90]), () => g.poly(leafShape.map(([u, v]) => { const q = m(u, v); return [q[0] + n.L * 0.035, q[1] + n.L * 0.055]; }), { fill: alpha(look.shadow, a) })); }
      // each leaf wears its number, the oldest first. A leaf that covers another covers its number too
      if (s.count > 0 && up > 0.6) for (const n of Q.nodes) { const at = n.map(0.6, 0), k = smooth(clamp(s.count * 2.2 - 0.17 * n.i)) * smooth(clamp((up - 0.6) / 0.25)), low = 1 - lit[n.i]; if (k > 0.01) w.paint(add3(n.map.m3(0.4, 0), [0, 0, 30]), () => g.with({ at, scale: [1, up] }, () => g.type(String(n.i + 1), [0, 0], 420, { anchor: "middle", base: "middle", weight: 600, fill: look.edge, alpha: (0.88 - 0.2 * low) * k }))); }
      w.done();
      if (s.arc > 0) {
        const a = -SIX, b = a - rad(T) * s.arc, r = 760, sides = [a, b].map((t) => [[Math.cos(t) * 120, Math.sin(t) * 120], [Math.cos(t) * r * 1.12, Math.sin(t) * r * 1.12]]), h = (a + b) / 2, k = smooth(s.arc * 3);
        g.wedge([0, 0], r, b, a, { fill: alpha(look.shadow, 0.5 * k) }).wedge([0, 0], r, b, a, { fill: alpha(look.petal, 0.34 * k) }).arc([0, 0], r, b, a, { stroke: look.petal, width: 3, alpha: k }).line(sides, { stroke: look.petal, width: 2, alpha: k });
        g.label(`${Number(T.toFixed(1))}°`, [Math.cos(h) * r * (env.tall ? 0.64 : 0.6), Math.sin(h) * r * (env.tall ? 0.64 : 0.6)], { size: env.tall ? 16 : 21, color: look.ink, bold: true, alpha: smooth(s.arc * 2 - 1), halo: look.edge });
      }
      const open = smooth((s.pitch - 50) / 14);
      if (open > 0.01) { const x = w.p([1, 0, 0]), o = w.p([0, 0, 0]), spin = Math.atan2((x[1] - o[1]) / up, x[0] - o[0]); g.with({ scale: [lerp(0.5, 1, open), lerp(0.5, 1, open) * up], alpha: smooth(open * 3) }, () => growingTip(g, look, s, spin, smooth((0.75 - g.px) / 0.35))); }
      // the far leaves sink into the page on the side where the words are
      if (!env.tall) { const V = go.view, veil = (x0, x1, k) => { if (k > 0.004) g.flood(g.linear([lerp(V[0], V[2], x0), 0], [lerp(V[0], V[2], x1), 0], range(7, (i) => [i / 6, alpha(look.ground, 0.9 * k * smooth(1 - i / 6))]))); }; veil(0.2, 0.46, s.west); veil(0.76, 0.58, s.east); }
    });
  },
  notes: {
    answer: "Many plants set each new leaf about 137.5 degrees around the stem from the last. That turn never divides a circle evenly, so no leaf ends up straight above another. The plant doesn't measure it. Each new leaf starts in the widest gap left by the older ones, and the angle follows. The order of leaves on a stem is called phyllotaxis.",
    meet: [["A pineapple", "Follow its scales around in slanting rows. Count the rows one way and then the other. You usually get 8 and 13, two neighbors in the Fibonacci series."], ["A sunflower", "Its first leaves come in pairs, and then the turn begins. Later the same turn places its seeds, in curves you can count: usually 34 one way and 55 the other."], ["Basil and mint", "They follow another rule. Leaves come in pairs, and each pair stands crosswise to the one below, which is also the widest gap."]],
    number: ["137.5°", "The golden angle. Cut a circle in two so that the whole is to the large part as the large part is to the small one. This is the small part."],
    wrong: ["Plants know the golden angle.", "They only fill gaps. Drops of magnetic liquid that push each other apart, let fall one by one in the middle of a dish, settle into the same angle."],
    about: { name: "Phyllotaxis", wiki: "https://en.wikipedia.org/wiki/Phyllotaxis" }, see: ["mathematics/spiral", "plants/branching", "plants/photosynthesis"],
  },
};
