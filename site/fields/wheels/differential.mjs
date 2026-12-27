// A differential, found again from the beginning: two half axles, an arm on each, and one bar pushed in its middle. The small gear is that bar with more ends.
// y runs along the axle, 0 is the middle of the car, the road lies at z -301. The car drives toward +x and turns left, so the wheel at +y is the inner one.
import { add3, space } from "../../engine/solid.mjs";
import { clamp, lerp, mod, phase, polar, range, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bar, CAR, cog, KIND, loft, near, print, slab, spot, turned, wheel, wheelShadow } from "./parts.mjs";

const ROLL = KIND.car.roll, HALF = CAR.half, R = 3 * HALF, ROAD = -CAR.axle; // on this circle the outer wheel goes exactly twice as far as the inner one
const PHI1 = (TAU * ROLL) / (R - HALF), PHI0 = 0.36, SKID = 1.06; // one turn of the inner wheel; where the first red prints lie before the start; how far the solid axle skids
const M = 4.4, SMALL = 10, SIDE = 16, HUB = 168; // the bevel gears: tooth size and teeth. HUB: where the hubs of the last screen stand
/** On a phone the last screen looks more along the axle, so that both hubs come out larger. */
const view = (g, s, env) => { const k = env?.tall ? s.hubs : 0, o = { yaw: s.yaw + 26 * k, pitch: s.pitch + 10 * k }, e = space(g, o).p([s.fx, s.fy, s.fz]); return space(g, { ...o, at: [-e[0], -e[1]] }); };
const blank = { look: { ink: "#000", edge: "#000" } };
const unit3 = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The outline of a gear with n teeth. k = 0 leaves only the teeth in `keep`, long arms on a thin hub; k = 1 is the whole gear. */
function toothed(n, keep, k, hub) {
  const r = (n * M) / 2, tip = r + 0.9 * M, full = r - 1.1 * M, root = lerp(hub, full, phase(k, 0, 0.55)), wide = (q) => lerp(4.4, 1.9, clamp((q - full) / (tip - full)));
  return range(n, (i) => { const away = Math.min(...keep.map((j) => Math.min(mod(i - j, n), mod(j - i, n)))) / (n / 4), f = away ? 0.002 + 0.998 * phase(k, 0.3 + 0.2 * Math.min(1, away), 0.75 + 0.25 * Math.min(1, away)) : 1, a = (i / n) * TAU, top = lerp(root, tip, f), mid = lerp(root, top, 0.5), h = (q) => (Math.min(1, f * 1.5) * wide(q)) / q;
    return [[root, -h(root)], [mid, -h(mid)], [top, -h(top)], [top, h(top)], [mid, h(mid)], [root, h(root)], [root, lerp(h(root), TAU / n - h(root), 0.33)], [root, lerp(h(root), TAU / n - h(root), 0.66)]].map(([q, b]) => polar(q, a + b)); }).flat();
}
/** A bevel gear cut from that outline. at: where the axles cross. axis: from there out to its back. */
function star(w, look, { at, axis, ref, n, partner, keep, k, hub, bore, turn, color, mark, layer }) {
  const U = unit3(add3(ref, axis, -(ref[0] * axis[0] + ref[1] * axis[1] + ref[2] * axis[2]))), V = cross(axis, U), h = (partner * M) / 2, back = axis[0] * w.eye[0] + axis[1] * w.eye[1] + axis[2] * w.eye[2] > 0, c = Math.cos(turn), d = Math.sin(turn);
  const put = (q) => ([x, y]) => [0, 1, 2].map((i) => at[i] + (U[i] * (x * c - y * d) + V[i] * (x * d + y * c) + axis[i] * h) * q), flat = toothed(n, keep, k, hub), k0 = lerp(0.8, 0.62, phase(k, 0, 0.5)); // an arm is thin, a gear is deep
  loft(w, { a: flat.map(put(k0)), b: flat.map(put(1)), color, layer, width: 1, holes: [range(24, (i) => put(back ? 1 : k0)(polar(back ? bore : bore / k0, (i / 24) * TAU)))], paintOf: (i) => (mark && i < 5 ? look.mark : undefined) });
}
/** One half axle, in pieces so that whatever sits on it sorts itself. */
function half(w, look, { cuts, turn, z = 0, stub }) {
  for (const [i, a] of cuts.slice(0, -1).entries()) { const b = cuts[i + 1], l = b - a; if (l < 0.5) continue; const lo = i === 0, hi = i === cuts.length - 2;
    turned(w, { at: [0, a, z], axis: [0, 1, 0], profile: [...(lo ? [[0, 0]] : []), [13, 0], [13, l], ...(hi ? [[0, l]] : [])], color: look.steel, gloss: 0.45, layer: lo && stub ? stub : near(w, [0, (a + b) / 2, 0]), mark: { turn, half: 0.36, bands: [lo ? 1 : 0] } }); }
}
/** The hub a wheel bolts to: a disc with five studs. */
function hub(w, look, { y, turn }) {
  const at = [0, y, 0], L = near(w, at), face = w.eye[1] > 0 ? 1 : -1;
  turned(w, { at, axis: [0, 1, 0], profile: [[0, -9], [72, -9], [74, -7], [74, 7], [72, 9], [0, 9]], color: look.steel, gloss: 0.35, layer: L, mark: { turn, half: 0.2, bands: [0, 1, 2, 3, 4] } });
  turned(w, { at, axis: [0, face, 0], profile: [[30, 9], [30, 20], [26, 24], [0, 24]], color: look.steel, gloss: 0.4, layer: L + 0.02 });
  for (let i = 0; i < 5; i++) { const p = spot(at, 50, turn + ((i + 0.5) / 5) * TAU, face * 9); bar(w, { from: p, to: add3(p, [0, face, 0], 16), r: 5, color: look.brass, layer: L + 0.01 }); }
}
const side = (s) => HALF + (1 - s.wheels) * 2600; // the wheels come in along the axle
const local = (r, a) => [r * Math.sin(a), R - r * Math.cos(a)]; // a point of the road, a radians ahead of the axle around the circle's middle

/** The road under the axle: two tracks, a red print for every turn, and the smear of a wheel that can't turn at its own speed. */
function road(g, s, env, seen) {
  const { look } = env, w = view(g, s, env), P = ([x, y]) => w.p([x, y, ROAD]), band = (r, wide, a, b, o) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) * 26)); g.poly([...range(n + 1, (i) => P(local(r - wide / 2, lerp(a, b, i / n)))), ...range(n + 1, (i) => P(local(r + wide / 2, lerp(b, a, i / n))))], o); };
  const inner = R - HALF, outer = R + HALF, tone = mix(look.ground, look.rule, 0.75);
  for (const r of [inner, outer]) band(r, 128, -s.phi - 2.6, -s.phi + 3.4, { fill: tone });
  g.line(range(90, (i) => P(local(R, -s.phi - 2.6 + (i / 89) * 6))), { stroke: look.rule, width: 1, dash: [6, 7] });
  if (s.skid > 0.001) for (const r of [inner, outer]) for (const [d, wide, a] of [[0, 122, 0.55], [-36, 26, 0.5], [30, 34, 0.5]]) band(r + d, wide, -s.skid, 0, { fill: look.rubber, alpha: a });
  for (const [r, step] of [[inner, PHI1], [outer, PHI1 / 2]]) for (let k = 0; k < 6; k++) { const at = k * step - PHI0; if (at > s.phi - s.skid + 1e-6) break; print(w, look, { at: local(r, at - s.phi), dir: at - s.phi, kind: "car", z: ROAD }); }
  for (const y of [side(s), -side(s)]) if (seen([0, y, 0], 520)) wheelShadow(w, look, { at: [0, y, 0], ground: ROAD });
  w.done();
}
/** The three angles. The ring is always the average of the two halves. a and b: how far the reader has turned each hub, in turns. */
const turnsOf = (s, env) => { const d = env?.since?.drive < Infinity ? phase(env.since.drive / 5, 0, 1) : 0; return { ring: (s.ring + d + (s.a + s.b) / 2) * TAU, left: (s.ring + d + s.rel + s.a) * TAU, right: (s.ring + d - s.rel + s.b) * TAU }; };
const grip = (k) => (s, env) => view(blank, s, env).p(spot([0, k * HUB, 0], 60, k > 0 ? turnsOf(s, env).left : turnsOf(s, env).right, k * -9 * (k > 0 ? 1 : -1)));

function draw(g, s, env) {
  const { look, view: V } = env, pre = view(g, s, env), seen = (p, r) => { const [x, y] = pre.p(p); return x > V[0] - r && x < V[2] + r && y > V[1] - r && y < V[3] + r; }, wide = V[2] - V[0] > 520;
  const { ring, left, right } = turnsOf(s, env);
  if (wide) road(g, s, env, seen);
  const w = view(g, s, env), { eye } = w, z = s.lift * 9000, C = [0, 0, z], pin = [Math.sin(ring), 0, Math.cos(ring)], across = cross([0, 1, 0], pin), front = pin[0] * eye[0] + pin[2] * eye[2], rel = left - ring, on = (y) => [0, y, z], lay = (y, k = 0) => near(w, [0, y, 0]) + k, X = s.apart * 300;
  const yFar = 34 + X * 0.75, yNear = -50 - X, yRing = 58 + X * 1.45, end = s.hubs > 0.01 ? HUB + (1 - s.hubs) * 400 : side(s) - 60, near0 = z < 5000 && X < 280;
  // the two halves of the axle, and what they carry
  const cut = (list) => [...new Set(list)].sort((a, b) => a - b);
  const nose = 22 * lerp(0.8, 0.62, phase(s.teeth, 0, 0.5)), stub = z < 5000 && nose > s.gap + 0.5; // the end of the far half, where it sticks out through its collar
  half(w, look, { stub: stub && lay(18, 0.02), cuts: cut([s.gap, ...(stub ? [nose] : []), ...(near0 ? [yFar + 5, yRing] : []).filter((y) => y > s.gap && y < end), end]), turn: left }); half(w, look, { cuts: cut([-end, ...(near0 ? [yNear - 5] : []).filter((y) => y > -end), -s.gap]), turn: right });
  if (s.hubs > 0.01) { hub(w, look, { y: end, turn: left }); hub(w, look, { y: -end, turn: right }); }
  for (const [y, a, off] of [[side(s), left, PHI0 * (R - HALF)], [-side(s), right, PHI0 * (R + HALF)]]) if (seen([0, y, 0], 420)) wheel(w, look, { at: [0, y, 0], turn: a + Math.PI + off / ROLL, ground: ROAD });
  if (z < 5000 && seen(C, 460)) {
    const o = { at: C, layer: 0 }, K = s.teeth, tooth = Math.PI / SIDE; // the arms stand half a tooth ahead of the bar's ends, so the bar rests on both
    star(w, look, { ...o, axis: [0, 1, 0], ref: [0, 0, 1], n: SIDE, partner: SMALL, keep: [0], k: K, hub: 17, bore: 13, turn: left + tooth, color: look.steel, mark: true, layer: lay(18) });
    star(w, look, { ...o, axis: [0, -1, 0], ref: [0, 0, 1], n: SIDE, partner: SMALL, keep: [0], k: K, hub: 17, bore: 13, turn: -right - tooth, color: look.steel, mark: true, layer: lay(-18) });
    const small = (k, off) => star(w, look, { ...o, at: add3(C, pin, k * off), axis: pin.map((v) => v * k), ref: [0, 1, 0], n: SMALL, partner: SIDE, keep: [0, 5], k: K, hub: 10.5, bore: 7, turn: -1.6 * rel, color: look.brass, layer: lay(0, front * k > 0 ? 0.5 : 0.1) });
    const rod = (k, off) => { bar(w, { from: add3(C, pin, k * (off + 8)), to: add3(C, pin, k * (off + lerp(42, 57, s.cage))), r: 6.6, color: look.steel, gloss: 0.4, layer: lay(0, front * k > 0 ? 0.6 : 0.05) }); };
    rod(1, 0); small(1, 0); if (X * 0.9 < 240) { small(-1, X * 0.9); rod(-1, X * 0.9); }
    // the push of the engine: a flat arrow that lies on the bar and leans on its pin
    if (s.push > 0.01) { const f = [Math.cos(ring), 0, -Math.sin(ring)]; slab(w, { at: add3(add3(C, pin, 39), f, -7.5 - (1 - s.push) * 150), u: f, v: [0, 1, 0], shape: [[0, 0], [-15, 11], [-15, 5], [-46, 5], [-46, -5], [-15, -5], [-15, -11]], h: 5, color: look.cream, layer: lay(0, front > 0 ? 0.7 : 0.55), width: 1.2 }); }
    if (X < 280) { // the cage, in four pieces, and the big ring
      const plate = (y, L) => slab(w, { at: on(y), u: pin, v: across, shape: [...range(9, (i) => polar(24, -1.5708 + (i / 8) * Math.PI)).map(([a, b]) => [a + 40, b]), ...range(9, (i) => polar(24, 1.5708 + (i / 8) * Math.PI)).map(([a, b]) => [a - 40, b])], h: -9, holes: [range(24, (i) => polar(15, (i / 24) * TAU))], color: look.enamel, layer: L });
      plate(yFar, lay(yFar + 6)); plate(yNear, lay(yNear - 4));
      for (const k of [-1, 1]) { const c = add3(C, pin, k * (58 + X * 0.95)), b = [[-15, -6], [15, -6], [15, 6], [-15, 6]].map(([a, d]) => add3(add3(add3(c, across, a), pin, d), [0, 1, 0], -50)), a = b.map((q) => add3(q, [0, 1, 0], 75)), n = cross(add3(b[1], b[0], -1), add3(b[2], b[1], -1))[1] > 0; loft(w, { a: n ? b : [...b].reverse(), b: n ? a : [...a].reverse(), color: look.enamel, layer: lay(front * k > 0 ? -30 : 30) }); }
      cog(w, look, { at: on(yRing), teeth: CAR.last[1], module: CAR.lastModule, face: 28, turn: ring, helix: 1, bore: 30, holes: 6, web: 0.88, color: look.brass }); }
  }
  w.done();
  if (s.names > 0.02 && !env.thumb) for (const [p, text] of [[[0, HALF, 330], "inner wheel\n2 turns"], [[0, 0, 130], "ring\n3 turns"], [[0, -HALF, 330], "outer wheel\n4 turns"]]) { const q = w.p(p); g.label(text, [q[0], q[1] - g.px * 38], { size: env.low ? 12.5 : 16, anchor: "middle", alpha: s.names, halo: true }); }
}

const deg = (v) => `${Math.round(v * 360)} degrees`, told = (s) => `Near hub ${deg(s.b)}, far hub ${deg(s.a)}, big ring ${deg((s.a + s.b) / 2)}`;
const box = (w, h, x = 0, y = 0) => [x - w / 2, y - h / 2, w, h], BARE = { apart: 1, teeth: 0, wheels: 0, cage: 0 };
export default {
  ask: "How can one engine turn two wheels at different speeds?",
  opening: { yaw: -52, pitch: 24, fx: 0, fy: 14, fz: 0, phi: 0, skid: 0, ring: 0.05, rel: 0, gap: 14, lift: 0, apart: 0, cage: 1, teeth: 1, wheels: 0, push: 0, hubs: 0, names: 0, a: 0, b: 0 },
  frame: box(260, 220), tall: box(240, 260),
  title: { set: {}, at: "tl", frame: box(236, 210), tall: box(158, 262, 6), room: [0.3, 0.04, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "Two wheels roll around a corner, and the red paint marks every turn. The outer wheel goes twice as far, so it has to turn twice as often.", at: "br", set: { yaw: -76, pitch: 56, fx: -1120, fy: 480, fz: ROAD, phi: PHI1, ring: 1.5, rel: -0.5, lift: 1, wheels: 1 }, frame: box(3400, 2560), tall: box(3100, 3300), room: [0.02, 0.08, 1, 0.84] },
    { say: "On one solid axle they must turn together, so a tire skids.", at: "br", set: { ...BARE, yaw: -58, pitch: 30, fx: -200, fy: 60, fz: -150, phi: PHI1 + SKID, skid: SKID, ring: 1.5 + (SKID * R) / ROLL / TAU, rel: -0.5, gap: 0, lift: 1, wheels: 1 }, frame: box(1750, 1150), tall: box(1650, 1600) },
    { say: "Cut the axle in the middle. Each half gets a red arm, and one brass bar lies against both. Push the middle of the bar, and both halves turn.", at: "br", set: { ...BARE, yaw: -68, pitch: 42, fz: 20, fy: 0, ring: 2.95, push: 1 }, frame: box(136, 120), tall: box(92, 132), room: [0, 0.02, 0.92, 0.94] },
    { say: "Now slow one wheel down. The bar swivels. One arm falls back, and the other moves ahead by the same amount. The bar still pushes both.", at: "br", set: { ...BARE, yaw: -70, pitch: 45, fx: 4, fy: 0, fz: 22, ring: 2.935, rel: -0.045, push: 1 }, frame: box(98, 86), tall: box(76, 112), room: [0, 0.04, 0.92, 0.96] },
    { say: "A bar can only swivel so far. Give it more ends, and it becomes a gear.", size: "l", at: "l", set: { apart: 1, cage: 0, wheels: 0, yaw: -62, pitch: 36, fy: 0, fz: 8, ring: 3.05, rel: -0.06 }, frame: box(116, 104), tall: box(92, 128), room: [0.34, 0.02, 1, 1] },
    { say: "A blue cage holds the small gear and its twin. The engine turns the big brass ring, and the ring carries the cage around.", at: "tl", set: { apart: 0.24, yaw: -56, pitch: 24, fy: 22, fz: 0, ring: 3.05, rel: -0.06 }, frame: box(330, 235), tall: box(330, 380), room: [0.16, 0.12, 1, 1] },
    { say: "On a straight road everything goes around together, as one block. The small gears ride along and don't spin at all.", at: "l", set: { yaw: -38, pitch: 16, fy: 10, ring: 3.97, rel: 0 }, frame: box(170, 170), tall: box(205, 250), room: [0.34, 0, 1, 1] },
    { say: "In the corner the small gears spin on their pins. What the inner wheel loses, the outer wheel gains.", at: "bl", set: { yaw: -38, pitch: 20, fy: 0, fz: 75, phi: PHI1, ring: 5.47, rel: -0.5, wheels: 1, names: 1 }, frame: box(1500, 1120), tall: box(1500, 1700), low: { frame: box(1500, 1500) } },
    { say: "The ring only pushes the pin in the middle of each small gear. Like the bar, the gear pushes both sides equally, and it can roll while it pushes. So both wheels are driven, and neither has to keep up with the other.", at: "l", set: { yaw: -48, pitch: 28, fy: -2, phi: PHI1, ring: 6.04, rel: -0.62 }, frame: box(112, 104), tall: box(130, 165), room: [0.36, 0, 1, 1] },
  ],
  play: { say: "Turn both hubs by their red marks, and bring the big ring back to where it began.", at: "bl", set: { yaw: -58, pitch: 20, fy: 0, phi: PHI1, ring: 6.05, rel: -0.89, hubs: 1 }, frame: box(430, 260), tall: box(312, 400) },
  handles: [
    { key: "b", min: -0.45, max: 0.45, label: "Turn of the near hub", from: 10, value: told, at: grip(-1) },
    { key: "a", min: -0.17, max: 0.19, label: "Turn of the far hub", from: 10, value: told, at: grip(1) },
  ],
  buttons: [{ name: "drive", label: "Drive straight", from: 10, lasts: 5, set: {}, says: "Both hubs and the big ring have made one whole turn together. The small gears never spun." }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw,
  notes: {
    answer: "The engine turns a big ring, and the ring carries a pair of small gears around with it. Each small gear sits between two gears, one for each wheel, and pushes both equally. On a straight road it rides along without spinning. In a corner it rolls between them, so the outer wheel can speed up by exactly what the inner wheel loses.",
    meet: [
      ["A car on a lift", "With the car in gear and the engine off, a mechanic can spin one driven wheel by hand. The other one turns backward, because the ring between them is held still."],
      ["A wheel on ice", "An ordinary differential gives both wheels the same push. If one stands on ice it spins, and the other gets almost no push either."],
      ["Tractors", "Many have a pedal that locks the two halves together, for mud, and lets go again for turning."],
      ["Go-karts", "Most have a solid back axle and no differential. The inside back wheel has to lift or slide in every corner."],
    ],
    number: ["½", "The ring always turns at the average of the two wheels. Hold one wheel still and the other goes twice as fast as the ring."],
    wrong: ["The differential sends the power to the wheel that has grip.", "An ordinary one pushes both wheels equally hard, whatever they stand on. That is why one wheel on ice can leave a car stuck."],
    about: { name: "Differential (mechanical device)", wiki: "https://en.wikipedia.org/wiki/Differential_(mechanical_device)" }, see: ["wheels/gearbox", "wheels/ackermann-steering", "mechanics/gear-ratio", "mechanics/leverage"],
  },
};
