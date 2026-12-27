// A field seen from above, with a fence straight across a hidden break in the rock. The far ends are carried apart, the break sticks, so the land bends. Then it slips, and the fence is straight again but in two halves.
import { clamp, hash, lerp, phase, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { strata, rockColor, push } from "./parts.mjs";

// ---- How ground bends beside a stuck fault: movement = (s / pi) * atan(x / D), the curve geologists fit to real faults. D is how deep the stuck part goes.
// The ground has been carried `pull` in all and has slipped `slip` at the break. What is left over is held in the rock as bending.
const X = 430, BACK = 300, BASE = 128, D = 62, U = 108, METERS = 2.6; // one unit of pull moves the two sides U apart, and stands for 2.6 meters
const BX = 0.42; // away from us is up the page and to the right. Straight up would look as if one side had dropped
const QUAKES = [0.8, 1.3, 2.32]; // when it lets go on the last screen: the waits are uneven, as they are on real faults
const slipped = (p) => QUAKES.reduce((s, q) => lerp(s, q, smooth(clamp((p - q) / 0.035))), 0);
const side = (x) => (x < 0 ? -1 : 1);
const carried = (x, pull, slip, k = side(x)) => U * ((slip / 2) * k + ((pull - slip) / Math.PI) * Math.atan(x / D));
// ---- Waves run out from the place that slipped first
const swell = (x, d, w) => { if (w <= 0 || w >= 1) return 0; const r = Math.hypot(x, (d - 95) * 1.25), R = w * 760, u = (R - r) / 210; return u < 0 || u > 1.6 ? 0 : 14 * Math.sin((TAU * (R - r)) / 80) * Math.exp(-2.1 * u) * smooth(clamp(u * 5)) * smooth(clamp((1 - w) * 4)); };

// ---- What grows in the field, from the front edge back. Rows run straight across the fault, so they bend with it.
const FENCE = 146, BANDS = [
  [0, 118, "front", [-430, -196, 178, 430]], [118, 128, "road", [-430, 430]], [128, 172, "grass", [-430, 430]], [172, 214, "vines", [-430, 210, 430]], [214, 262, "orchard", [-430, -160, 430]], [262, 300, "wheat", [-430, 90, 430]],
];
const TREES = range(2).flatMap((r) => range(36, (i) => [-418 + i * 24 + (r % 2 ? 11 : 0), 249 - r * 20, 8 + 2.2 * hash(i, r + 4)])).filter(([x]) => x > -425 && x < 425 && (x < -345 || x > -238) && Math.abs(x) > 5);
const SHEEP = [[-262, 156], [-238, 162], [-196, 153], [-118, 160], [-92, 157], [70, 161], [104, 155], [128, 162], [246, 157], [288, 161], [312, 154]];
const POSTS = range(20, (i) => -418 + i * 22).flatMap((x) => (x < -4 ? [x, -x] : [])).sort((a, b) => a - b);
const PIT = { x: 104, d0: 14, d1: 104, deep: 24 };
const JAG = range(47, (i) => { const d = -20 + i * 4; return [15 * Math.sin(d / 7.3 + 0.6) * (0.62 + 0.38 * Math.sin(d / 17)) + 3.4 * (hash(i, 3) - 0.5), d]; }); // the rough edge both rocks share
const BITS = range(90, (i) => [(hash(i, 1) - 0.5) * 2, hash(i, 2), 0.9 + 2 * hash(i, 5) ** 2]);

export default {
  ask: "Why does the ground sit still for a hundred years, then jump in seconds?",
  opening: { pull: 0, slip: 0, wave: 0, pit: 0, arrows: 0, mend: 0, size: 0, auto: 0 },
  frame: [-450, -330, 1030, 480], tall: [-130, -330, 330, 480],
  title: { set: { pull: 1.7, slip: 1.7 }, frame: [-425, -300, 873, 545], tall: [-195, -345, 390, 600], at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "A fence runs straight across a farm. Under the soil there is a break in the rock, a fault. It cuts from the front of this block to the back.", at: "bl", set: {} },
    { say: "The left side is being carried away from us and the right side toward us, about as fast as fingernails grow. The land doesn't break. It bends. The bend is drawn far bigger than in life.", at: "bl", frame: [-500, -365, 1130, 530], tall: [-150, -370, 350, 560], set: { pull: 0.9, arrows: 1 } },
    { say: "Dig down to the fault. Its two rough edges are squeezed together so hard that their bumps lock. The middle is stuck while the ends keep moving.", at: "bl", on: "basalt", frame: [-112, -124, 280, 140], tall: [-58, -190, 184, 214], set: { pull: 0.95, pit: 1 } },
    { say: "Then the bumps break.", size: "l", at: "tr", frame: [-150, -372, 576, 360], tall: [-85, -210, 230, 260], room: [0, 0, 1, 1], set: { pull: 0.97, slip: 0.4, wave: 0.13, pit: 1 } },
    { say: "In seconds both sides spring straight, and the jolt runs out through the ground in waves. That is an earthquake.", at: "tr", frame: [-350, -438, 1028, 643], tall: [-110, -365, 300, 540], room: [0, 0, 1, 1], set: { pull: 1, slip: 0.95, wave: 0.46, pit: 1 } },
    { say: "Each half of the fence is straight again, but the halves no longer meet. In 1906 an earthquake in California left a real fence 2.6 meters apart like this.", at: "tr", frame: [-70, -360, 470, 294], tall: [-45, -300, 200, 236], room: [0, 0, 1, 1], set: { pull: 1, slip: 1, pit: 1, size: 1 } },
    { say: "The farmer joins the halves with new rails. By then the bumps have locked again, and the land is already bending.", at: "tr", frame: [-131, -375, 576, 360], tall: [-70, -310, 250, 360], room: [0, 0, 1, 1], set: { pull: 1.45, slip: 1, pit: 1, mend: 1 } },
    { say: "The land bends a little more each year, but the rough rock holds on. When the bent land pulls harder than the rock can grip, a hundred years of bending lets go at once.", at: "bl", frame: [-515, -300, 873, 545], tall: [-95, -250, 260, 330], room: [0, 0, 1, 1], set: { pull: 1.8, slip: 1, pit: 1, mend: 1 } },
  ],
  play: { say: "Pull the right side toward you, slowly.\nTry to make it slide without a jump.", at: "bl", frame: [-592, -330, 980, 610], tall: [-130, -440, 350, 710], room: [0, 0, 1, 1], set: { pull: 1.18, auto: 1, pit: 1, size: 1 } },
  handles: [{ key: "pull", min: 0, max: 2.5, label: "How far the two sides have been carried", value: (s) => { const slip = slipped(s.pull), m = (v) => (v * METERS).toFixed(1); return `The halves of the fence are ${m(slip)} meters apart, and the land is bent by ${m(Math.max(0, s.pull - slip))} meters more`; }, from: 9, at: (s, env) => { const x = env.tall ? 110 : 242, c = carried(x, s.pull, slipped(s.pull)); return [x + BX * (FENCE - c), c - FENCE - 12]; } }],
  thumb: 0, strip: [2, 3, 5, 6],

  draw(g, s, env) {
    const { look } = env, slip = lerp(s.slip, slipped(s.pull), s.auto), load = s.pull - slip, soil = mix(look.rust, look.basalt, 0.5), out = { stroke: look.edge, width: 1.7 };
    const pg = (x, d, h = 0, k = side(x)) => { const c = carried(x, s.pull, slip, k); return [x + BX * (d - c), c - d - h - swell(x, d, s.wave)]; };
    const xs = (a, b) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / 13)); return range(n + 1, (i) => lerp(a, b, i / n)); }, row = (a, b, d, k, h = 0) => xs(a, b).map((x) => pg(x, d, h, k));
    const area = (a, b, d0, d1, k) => [...row(a, b, d0, k), ...row(a, b, d1, k).reverse()], halves = [[-1, -X, 0], [1, 0, X]];

    // ---- the shadow on the page, then the cut front of the block
    for (const [k, a, b] of halves) for (let i = 0; i < 9; i++) { const far = pg(b, BACK, 0, k); g.poly([...xs(a, b).map((x) => { const p = pg(x, 0, 0, k); return [p[0] + 8 + i * 1.3, p[1] + BASE + 2 + i * 2.5]; }), ...(k > 0 ? [[far[0] + 12 + i * 3.4, far[1] + BASE + 4 + i * 2.6], far] : []), pg(b, 0, 0, k), pg(a, 0, 0, k)], { fill: look.shadow, alpha: 0.06 }); }
    const layers = [{ kind: "soil", h: 12 }, { kind: "shale", h: 19 }, { kind: "sandstone", h: 30 }, { kind: "limestone", h: 27 }, { kind: "granite", h: 60 }];
    for (const [k, a, b] of halves) {
      const face = [...row(a, b, 0, k), ...row(a, b, 0, k).reverse().map(([x, y]) => [x, y + BASE])];
      g.poly(face, { fill: soil }).with({ clip: face }, () => strata(g, look, { layers, x0: a, x1: b, warp: (x, y) => { const p = pg(x, 0, 0, k); return [p[0], p[1] + y]; }, mark: 10, seed: 4 + k }));
      g.poly(face, out);
      const [fx, y0] = pg(0, 0, 0, k), L = range(17, (i) => [fx + k * (0.4 + 2.6 * hash(i, 6 + k)), y0 + (i / 16) * BASE]); g.poly([[fx, y0], ...L, [fx, y0 + BASE]], { fill: shade(soil, -0.35) }); // the fault on the cut face: a rough line with crushed rock along it
    }
    // a face of the block that runs away from us, in shade: its right end, and the bare wall of the fault. Rock that has slid is scratched along the way it went
    const wall = (x, d0, d1, k, scratched) => { const a = pg(x, d0, 0, k), b = pg(x, d1, 0, k); let y = 0; for (const l of layers) { const h = Math.min(l.h, BASE - y), c = mix(rockColor(look, l.kind), look.basalt, 0.36), q = [a, b, [b[0], b[1] + h], [a[0], a[1] + h]].map((p) => [p[0], p[1] + y]); g.poly(q, { fill: g.linear(a, b, [[0, c], [1, shade(c, -0.18)]]), stroke: look.edge, width: 0.9 }); y += h; } g.line(range(scratched ? 34 : 16, (i) => { const u = hash(i, 71) * 0.7, v = u + 0.12 + 0.3 * hash(i, 72), z = BASE * hash(i, 73); return [u, Math.min(1, v)].map((e) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e) + z]); }), { stroke: scratched ? mix(look.cream, look.rust, 0.35) : look.edge, width: 1, alpha: scratched ? 0.5 : 0.35 }); g.poly([a, b, [b[0], b[1] + BASE], [a[0], a[1] + BASE]], out); };

    // ---- the top of the land, one strip of crops at a time
    for (const [k, a, b] of halves) {
      const line = (d, o) => g.line(row(a, b, d, k), o);
      for (const [d0, d1, kind, cuts] of BANDS) for (let c = 0; c < cuts.length - 1; c++) {
        const p = Math.max(a, cuts[c]), q = Math.min(b, cuts[c + 1]); if (q <= p) continue;
        const own = { front: [mix(look.moss, look.rust, 0.34), mix(look.rust, look.basalt, 0.34), mix(look.cream, look.ochre, 0.5)][c], road: mix(look.cream, look.ochre, 0.3), grass: mix(look.moss, look.ochre, 0.16), vines: c ? mix(look.cream, look.ochre, 0.42) : mix(look.ochre, look.rust, 0.2), orchard: c ? mix(look.moss, look.cream, 0.34) : mix(look.moss, look.ochre, 0.5), wheat: c ? mix(look.rust, look.ochre, 0.35) : mix(look.ochre, look.cream, 0.2) }[kind], sh = area(p, q, d0, d1, k);
        g.poly(sh, { fill: own, stroke: own, width: 0.8 });
        const rows = (gap, o, lift = 0) => { const n = Math.round((d1 - d0) / gap); g.with({ clip: sh }, () => g.line(range(n, (i) => row(p, q, d0 + (i + 0.5) * gap + lift, k)), o)); };
        if (kind === "front" && c === 0) { rows(9.8, { stroke: shade(own, -0.36), thick: 4.4, alpha: 0.7 }, -1.8); rows(9.8, { stroke: mix(look.moss, look.basalt, 0.2), thick: 6.6, dash: [0.1, 9.6], cap: "round" }); rows(9.8, { stroke: mix(look.moss, look.cream, 0.36), thick: 3.2, dash: [0.1, 9.6], cap: "round" }, 1.1); }
        if (kind === "front" && c === 2) { rows(4.4, { stroke: shade(own, -0.3), thick: 1.2, dash: [7, 2.4] }); rows(4.4, { stroke: shade(own, 0.4), thick: 1.1 }, 1.7); }
        if (kind === "front" && c === 1) { rows(6.2, { stroke: shade(own, -0.32), thick: 2.6 }); rows(6.2, { stroke: shade(own, 0.2), thick: 0.9 }, 1.9); }
        if (kind === "wheat") { rows(4, { stroke: shade(own, -0.24), thick: 1.1 }); rows(4, { stroke: shade(own, 0.3), thick: 1, dash: [5, 4] }, 1.5); }
        if (kind === "vines") { rows(8.4, { stroke: shade(own, -0.34), thick: 2.6, alpha: 0.6 }, -2); rows(8.4, { stroke: mix(look.moss, look.basalt, 0.28), thick: 4.2, dash: [5, 2.6] }); rows(8.4, { stroke: mix(look.moss, look.cream, 0.2), thick: 1.5, dash: [3.4, 4.2] }, 1); }
        if (kind === "road") g.line([row(p, q, d0 + 3, k), row(p, q, d1 - 3, k)], { stroke: shade(own, -0.24), thick: 1.4 });
        if (kind === "grass") g.line(range(110, (i) => { const x = lerp(p, q, hash(i, 21 + k)), z = lerp(d0 + 2, d1 - 3, hash(i, 22 + k)); return [pg(x, z, 0, k), pg(x + 1.2, z, 3.6, k)]; }), { stroke: shade(own, -0.34), width: 0.9, alpha: 0.8 });
        g.line([row(p, q, d0, k), row(p, q, d1, k)], { stroke: look.edge, width: 0.8, alpha: 0.5 }); if (c) g.line([pg(p, d0, 0, k), pg(p, d1, 0, k)], { stroke: look.edge, width: 0.9, alpha: 0.6 });
      }
      if (k > 0) wall(X, 0, BACK, 1); else if (slip * U > 1) wall(0, Math.max(0, BACK - slip * U - 5), BACK, -1, true);
      line(BACK, out); line(0, { stroke: look.edge, width: 1.3 }); g.line([pg(k * X, 0, 0, k), pg(k * X, BACK, 0, k)], out);
    }
    // ---- the crack at the surface: a faint line at first, then torn earth
    const tear = 0.5 + 3.8 * clamp(slip * 2) * (1 - 0.5 * s.mend), low = Math.min(pg(0, 0, 0, -1)[1], pg(0, 0, 0, 1)[1]), high = Math.max(pg(0, BACK, 0, -1)[1], pg(0, BACK, 0, 1)[1]), long = low - high, seam = (y, o) => [o - BX * y, y - swell(0, -y, s.wave)], ragged = range(47, (i) => [i, low - (long * i) / 46]);
    g.poly([...ragged.map(([i, y]) => seam(y, -tear * (0.4 + 0.9 * hash(i, 8)))), ...ragged.reverse().map(([i, y]) => seam(y, tear * (0.4 + 0.9 * hash(i, 9))))], { fill: shade(soil, -0.38) });
    for (const k of [-1, 1]) g.line([pg(0, k < 0 ? BACK : 0, 0, -1), pg(0, k < 0 ? BACK : 0, 0, 1)], out); // the edge of the block, where it has stepped
    if (slip > 0.02) for (const [u, v, r] of BITS) { g.circle(seam(low - v * long, u * tear * 1.9), r * 0.9 * clamp(slip * 3), { fill: mix(soil, look.ochre, v * 0.4), stroke: look.edge, width: 0.6 }); }

    // ---- the pit: soil dug away to show the rock from above
    if (s.pit > 0) {
      const w = PIT.x * phase(s.pit, 0, 0.8), deep = PIT.deep * phase(s.pit, 0.1, 1), mid = (PIT.d0 + PIT.d1) / 2, half = (PIT.d1 - PIT.d0) / 2, d0 = mid - half, d1 = mid + half, down = (p) => [p[0], p[1] + deep], rockL = mix(look.slate, look.cream, 0.18), rockR = rockColor(look, "granite");
      // earth thrown up beside it
      const heap = pg(PIT.x + 46, 44), H = 30 * phase(s.pit, 0.15, 1); g.shadow([heap[0] + 8, heap[1] + 3], 42, 9, 0.55 * s.pit).poly([...range(19, (i) => { const u = i / 9 - 1; return [heap[0] + u * 33, heap[1] - H * (1 - Math.abs(u) ** 1.7) * (0.92 + 0.14 * hash(i, 12)) + 3 * (1 - u * u)]; }), ...range(9, (i) => [heap[0] + 33 - i * 8.2, heap[1] + 7 * Math.sin((i / 8) * Math.PI)])], { fill: g.linear([heap[0] - 26, heap[1] - H], [heap[0] + 26, heap[1]], [[0, shade(soil, 0.24)], [0.55, soil], [1, shade(soil, -0.35)]]), stroke: look.edge, width: 1.3 });
      range(26, (i) => g.circle([heap[0] + (hash(i, 14) - 0.5) * 44, heap[1] - H * 0.62 * hash(i, 15)], 1 + 1.4 * hash(i, 16), { fill: shade(soil, i % 2 ? 0.34 : -0.3), alpha: phase(s.pit, 0.5, 1) }));
      const holes = [-1, 1].map((k) => area(k < 0 ? -w : 0, k < 0 ? 0 : w, d0, d1, k)), sunk = holes.map((h) => h.map(down)), bump = (j, d, k) => { const p = pg(0, d, 0, k); return down([p[0] + j, p[1]]); }, rocks = [];
      for (const k of [-1, 1]) {
        const a = k < 0 ? -w : 0, b = k < 0 ? 0 : w, hole = area(a, b, d0, d1, k), rock = k < 0 ? rockL : rockR;
        g.poly(hole, { fill: shade(soil, -0.45) }).with({ clip: hole }, () => {
          // the far wall: turf, soil, broken rock
          const top = row(a, b, d1, k); g.poly([...top, ...[...top].reverse().map(down)], { fill: soil }); g.line(range(18, (i) => { const x = lerp(a, b, (i + 0.5) / 18), p = pg(x, d1, 0, k); return [[p[0], p[1] + deep * 0.2 * hash(i, 17)], [p[0] + 1, p[1] + deep * (0.5 + 0.4 * hash(i, 18))]]; }), { stroke: shade(soil, -0.4), width: 1, alpha: 0.7 });
          // the wall on the left, which faces us too. On the right half it is the other side's earth, bare once the halves have parted
          if (k < 0 || slip > 0.02) { const L = [d0, d1].map((d) => pg(k < 0 ? -w : 0, d, 0, k)); g.poly([L[0], L[1], down(L[1]), down(L[0])], { fill: shade(soil, -0.24) }).line([down(L[0]), down(L[1])], { stroke: look.edge, width: 1.1 }); }
          // the rock floor. Both sides have the same rough edge, so they fit like a key in a lock until they slip.
          const edge = JAG.map(([j, d]) => bump(j, d, k)), body = [...edge, down(pg(k * 130, 170, 0, k)), down(pg(k * 130, -30, 0, k))];
          rocks.push(() => g.with({ clip: holes }, () => g.with({ clip: sunk }, () => {
            g.with({ clip: body }, () => {
              strata(g, look, { layers: [{ kind: "granite", h: 210, color: rock }], x0: Math.min(0, k * 130) - 18, x1: Math.max(0, k * 130) + 18, y: 0, warp: (x, y) => down(pg(x, 170 - y, 0, k)), mark: 9.5, seed: 8 + k });
              g.line(edge, { stroke: k < 0 ? shade(rock, 0.45) : shade(rock, -0.42), thick: 5, alpha: 0.55 });
              // strain opens hairline cracks beside the bumps
              const c = clamp(load * 1.15); g.line(JAG.filter((_, i) => i % 4 === (k < 0 ? 1 : 3)).map(([j, d], i) => { const l = (9 + 17 * hash(i, 31)) * c, y = 0.5 + 0.7 * hash(i, 32), o = bump(j, d, k); return [o, [o[0] + k * l * 0.45, o[1] + k * l * 0.3 * y], [o[0] + k * l, o[1] + k * l * 0.75 * y]]; }), { stroke: look.edge, width: 1.1 });
            });
            g.line(edge, { stroke: look.edge, width: 2.4 });
          })));
          g.line(top.map(down), { stroke: look.edge, width: 1.1 });
          if (k < 0) rocks.push(() => g.with({ clip: holes[0] }, () => { const L = [d0, d1].map((d) => down(pg(-w, d, 0, k))); g.poly([L[0], L[1], [L[1][0] + deep * 0.55, L[1][1]], [L[0][0] + deep * 0.55, L[0][1]]], { fill: look.edge, alpha: 0.4 }); }));
        });
      }
      for (const f of rocks) f();
      for (const k of [-1, 1]) {
        g.line(k < 0 ? [...row(0, -w, d0, k), ...row(-w, 0, d1, k)] : [...row(0, w, d0, k), ...row(w, 0, d1, k)], { stroke: look.edge, width: 1.9 });
      }
      // crushed rock flies out as the bumps break
      const dust = s.wave > 0 ? Math.sin(Math.PI * clamp(s.wave * 1.15)) : 0; if (dust > 0) range(26, (i) => { const [j, d] = JAG[8 + (i % 26)], a = hash(i, 41) * TAU, r = (6 + 26 * hash(i, 42)) * dust, [ox, oy] = bump(j, d, i % 2 ? 1 : -1); if (d > d0 && d < d1) g.circle([ox + Math.cos(a) * r, oy + Math.sin(a) * r * 0.6 - 10 * dust], (1 + 2 * hash(i, 43)) * dust, { fill: i % 2 ? rockL : rockR, stroke: look.edge, width: 0.7 }); });
    }

    // ---- what stands on the land, back to front
    const tree = ([x, d, r]) => { const p = pg(x, d); g.ellipse([p[0] + r * 0.62, p[1] + r * 0.06], r * 1.1, r * 0.5, { fill: look.edge, alpha: 0.34 }).circle([p[0], p[1] - r * 0.8], r, { fill: shade(mix(look.moss, look.basalt, 0.4), -0.1), stroke: look.edge, width: 0.9 }).circle([p[0] - r * 0.16, p[1] - r * 0.95], r * 0.74, { fill: mix(look.moss, look.basalt, 0.16) }).circle([p[0] - r * 0.32, p[1] - r * 1.14], r * 0.36, { fill: mix(look.moss, look.cream, 0.28) }); if (hash(x, 5) > 0.45) for (let i = 0; i < 4; i++) g.circle([p[0] + r * 0.62 * Math.cos(i * 1.9 + x), p[1] - r * 0.8 + r * 0.55 * Math.sin(i * 1.9 + x)], r * 0.11, { fill: look.rust }); };
    TREES.slice().sort((p, q) => q[1] - p[1]).forEach(tree);
    { const [x, y] = pg(-292, 226), wall = mix(look.rust, look.cream, 0.05), roof = mix(look.slate, look.basalt, 0.25), silo = mix(look.cream, look.slate, 0.2); // the barn
      g.poly([[x - 34, y], [x + 36, y], [x + 54, y + 7], [x + 20, y + 9]], { fill: look.edge, alpha: 0.32 }).rect(x + 35, y - 44, 15, 44, { fill: g.linear([x + 35, 0], [x + 50, 0], [[0, shade(silo, 0.3)], [0.5, silo], [1, shade(silo, -0.35)]]), stroke: look.edge, width: 1.1 }).poly([[x + 35, y - 44], [x + 37, y - 50], [x + 42.5, y - 53], [x + 48, y - 50], [x + 50, y - 44]], { fill: shade(roof, 0.12), stroke: look.edge, width: 1.1 });
      g.rect(x - 34, y - 20, 66, 20, { fill: wall, stroke: look.edge, width: 1.2 }).line(range(12, (i) => [[x - 29 + i * 5.2, y - 20], [x - 29 + i * 5.2, y]]), { stroke: shade(wall, -0.4), width: 0.7, alpha: 0.7 }).poly([[x - 38, y - 18], [x + 36, y - 18], [x + 31, y - 40], [x - 33, y - 40]], { fill: g.linear([x, y - 40], [x, y - 18], [[0, shade(roof, 0.3)], [1, roof]]), stroke: look.edge, width: 1.2 }).rect(x - 9, y - 15, 17, 15, { fill: shade(wall, -0.5), stroke: look.cream, width: 1.3 }).line([[[x - 9, y - 15], [x + 8, y]], [[x + 8, y - 15], [x - 9, y]]], { stroke: look.cream, width: 1.2 }); }
    for (const [i, [x, d]] of SHEEP.entries()) { const [a, b] = pg(x, d), f = i % 3 ? 1 : -1; g.ellipse([a + 2, b + 0.5], 6.5, 2.2, { fill: look.edge, alpha: 0.35 }).line([[[a - 2.6, b - 3], [a - 2.6, b]], [[a + 2.6, b - 3], [a + 2.6, b]]], { stroke: look.edge, thick: 1.1 }).ellipse([a, b - 5], 5.6, 3.7, { fill: shade(look.cream, 0.25), stroke: look.edge, width: 0.9 }).ellipse([a + f * 5.6, b - 5.6], 2.1, 1.7, { fill: look.basalt }); }

    // ---- the fence: watch this
    const rail = (pts, color) => { g.line(pts, { stroke: look.edge, thick: 2.7 + 2 * g.px, cap: "butt" }).line(pts, { stroke: color, thick: 2.7, cap: "butt" }); g.line(pts.map(([x, y]) => [x, y - 0.75]), { stroke: shade(color, 0.42), thick: 0.7 }); }, post = ([x, y], color, h = 21) => { g.rect(x - 1.9, y - h, 3.8, h, { fill: g.linear([x - 1.9, 0], [x + 1.9, 0], [[0, shade(color, 0.3)], [1, shade(color, -0.25)]]), stroke: look.edge, width: 1 }).rect(x - 2.4, y - h - 1.4, 4.8, 1.9, { fill: shade(color, 0.35), stroke: look.edge, width: 0.8 }); }, teal = look.quartz, broke = clamp(slip * 6), fresh = mix(look.cream, look.ochre, 0.18);
    for (const [k, a, b] of halves) { g.line(row(a, b, FENCE - 4, k), { stroke: look.edge, thick: 2.6, alpha: 0.32 }); for (const h of [8, 16]) { const e = k * 1.5 * broke + k * 2.4 * broke * hash(h, k + 3), pts = k < 0 ? row(-X + 2, e, FENCE, k, h) : row(e, X - 2, FENCE, k, h); const tip = k < 0 ? pts.length - 1 : 0; pts[tip] = [pts[tip][0], pts[tip][1] + broke * (h === 16 ? 2.6 : 1.2)]; rail(pts, teal); } }
    if (s.mend > 0) { // new rails from one broken end to the other
      const A = pg(-11, FENCE), B = pg(11, FENCE), u = phase(s.mend, 0.35, 0.8), at = (v) => [lerp(A[0], B[0], v), lerp(A[1], B[1], v)]; for (const h of [8, 16]) if (u > 0) rail([[A[0], A[1] - h], [at(u)[0], at(u)[1] - h]], fresh);
      for (const [i, v] of [0.25, 0.5, 0.75].entries()) { const q = phase(s.mend, 0.3 + i * 0.12, 0.62 + i * 0.12) * phase(Math.hypot(A[0] - B[0], A[1] - B[1]), 30, 60); if (q > 0) post([at(v)[0], at(v)[1] - (1 - q) * 160], fresh); }
    }
    for (const x of POSTS) post(pg(x, FENCE), teal);

    // ---- how far each side has been carried, at the scale of the drawing
    if (s.arrows > 0) for (const k of [-1, 1]) { const far = carried(k * X, s.pull, slip, k) * phase(s.arrows, 0.2, 1), y = env.tall ? -34 : -150, x = k * (env.tall ? 128 : X + 46) - BX * y, z = far * (env.tall ? carried(128, 1, 0) / carried(X, 1, 0) : 1); push(g, look, [x, y], [x - BX * z, y + z], { thick: 17, alpha: clamp(Math.abs(far) / 16) }); }
    if (s.arrows > 0) { const was = [-X, X].map((x) => [x + BX * FENCE, -FENCE - 8]); g.line(was, { stroke: look.edge, width: 4, alpha: 0.5 * s.arrows, dash: [11, 8] }).line(was, { stroke: look.cream, width: 2.4, alpha: s.arrows, dash: [11, 8] }); } // where the fence used to run
    if (s.size > 0 && slip > 0.05) { const off = ([x, y]) => [x + 24, y - 12], a = off(pg(-1, FENCE, 0, -1)), b = off(pg(1, FENCE, 0, 1)), L = [[[a[0] - 6, a[1]], [a[0] + 6, a[1]]], [[b[0] - 6, b[1]], [b[0] + 6, b[1]]], [a, b]]; g.with({ alpha: phase(s.size, 0.4, 1) }, () => g.line(L, { stroke: look.cream, width: 6 }).line(L, { stroke: look.ink, width: 2.2 }).label(`${(slip * METERS).toFixed(1)} m`, [(a[0] + b[0]) / 2 + 12, (a[1] + b[1]) / 2], { size: env.tall ? 17 : 23, bold: true, anchor: "start", color: look.ink, halo: look.cream })); } // along the fault, the way it slipped
  },
  notes: {
    answer: "Slow movement deep below carries the two sides of a fault past each other, but rough rock usually keeps the fault itself stuck. So the land beside it bends and stores the push, like a drawn bow. When the pull beats the grip, the fault slips in seconds and the land springs straight. That jolt is an earthquake.",
    meet: [
      ["San Francisco, 1906", "Fences and roads north of the city were cut and shifted. By comparing old land surveys with new ones, Harry Fielding Reid worked out that the land had been bending for years before it broke."],
      ["A sticking door", "Push gently and nothing happens. Push harder and it flies open. Your arm bent a little first, and that stored push is what throws the door."],
      ["A violin", "The bow grabs the string, drags it aside and lets it slip, hundreds of times a second. Each slip is a tiny earthquake you hear as a note."],
      ["The ground at rest", "Satellite positioning can measure land beside a stuck fault bending a few millimeters a year, long before anything breaks."],
    ],
    number: ["2.6 m", "How far one California fence was shifted by the earthquake of 1906. The land beside it had been bending for many years. The slip took seconds."],
    wrong: ["In an earthquake the ground splits open and swallows things.", "The two sides are pressed hard together the whole time. They slide past each other. Cracks at the surface are shallow."],
    about: { name: "Elastic-rebound theory", wiki: "https://en.wikipedia.org/wiki/Elastic-rebound_theory" }, see: ["mechanics/static-friction", "music/bow", "mechanics/spring", "geology/plate-tectonics"],
  },
};
