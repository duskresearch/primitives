import { TAU, clamp, hash, lerp, mod, polar, rad, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import look from "./look.mjs";
import { OVEN, bowl, oven, round, thread, waveLine } from "./parts.mjs";

// The oven is 1 unit to the millimeter. A wave is 122 mm long, so along a wall-to-wall wave the places that never move lie 61 mm apart.
// The soup's molecules sit in the middle of the bowl, a billion times too large, and only show once the camera is deep in the soup.
const [RX, RY, RW, RD] = OVEN.room, F = OVEN.floor, HALF = 61, MID = [RX + RW / 2, RY + RD / 2], SOUP = 68, SWING = 0.49; // on screen, swings each second: five billion times slower than in the oven
const strength = (x, y) => (Math.sin((Math.PI * (x - RX)) / HALF) ** 2 + Math.sin((Math.PI * (y - RY)) / HALF) ** 2) / 2; // two waves, one from side to side and one from front to back
// ---- the soup as rings and slices. HEAT[i][j][k] is all the wave a piece has met by the time the plate has turned k steps of 5 degrees.
const RINGS = 17, SLICES = 60, SUM = range(RINGS, (i) => range(SLICES, (j) => { const r = ((i + 0.5) / RINGS) * SOUP, a = ((j + 0.5) / SLICES) * TAU, out = [0]; for (let k = 0; k < 72; k++) { const b = a + rad(5 * k + 2.5); out.push(out[k] + strength(MID[0] + r * Math.cos(b), MID[1] + r * Math.sin(b))); } return out; }));
const warmth = (i, j, turn) => { const k = turn / 5, n = Math.min(71, Math.floor(k)), S = SUM[i][j]; return k < 1 ? S[1] : lerp(S[n], S[n + 1], k - n) / k; };
const even = (turn) => { let lo = 1, hi = 0; for (let i = 2; i < RINGS; i++) for (let j = 0; j < SLICES; j++) { const v = warmth(i, j, turn); lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; };
const view = (s, g = { px: 1, look }) => space(g, { yaw: s.yaw, pitch: s.pitch, at: [0, 0] }), top = (s) => view(s).p([MID[0], MID[1], F + 39]);
/** How far the surface of the soup has opened around the camera, as a radius. */
const open = (deep) => SOUP * (0.985 + 30 * Math.max(0, deep - 0.1) ** 4);
const FRONT = { yaw: -15, pitch: 20 }, C = top(FRONT), deepFrame = (w, h, u = 0.5, v = 0.5) => [C[0] - w * u, C[1] - h * v, w, h];
// ---- molecules, a little out of line. The first one is the one the story looks at.
const WATER = range(13, (i) => range(11, (j) => { const p = [(i - 6) * 7.7 + (j % 2 ? 3.8 : 0), (j - 5) * 6.9]; return i === 6 && j === 5 ? { p: [0, 0], rest: 118 } : { p: [p[0] - 3.8 + 1.1 * spread(i * 11 + j, 1), p[1] + 1.1 * spread(i * 11 + j, 2)], rest: (hash(i * 11 + j, 3) > 0.5 ? 180 : 0) + 34 * spread(i * 11 + j, 4) }; })).flat();

export default {
  ask: "Why does the soup get hot and the oven stay cool?",
  live: true, still: 0.55,
  opening: { ...FRONT, deep: 0, force: 0, heat: 0, turn: 0, stand: 0, warm: 0, ice: 0, on: 1, crowd: 1, waves: 0, steam: 0 },
  frame: [-290, -290, 580, 400], tall: [-200, -290, 400, 480],
  title: { set: {}, frame: [-286, -300, 600, 418], tall: [-206, -330, 330, 440], at: "bl", room: [0, 0.02, 1, 0.77] },
  beats: [
    { say: "Radio waves fill the box. They pass through the air and through the china, and the soup soaks them up.", at: "l", set: { waves: 1 }, frame: [-262, -214, 280, 224], tall: [-186, -262, 250, 350] },
    { say: "Soup is mostly water. A molecule of water has a plus end, and its other end is minus.", at: "r", set: { deep: 1, crowd: 0, waves: 1 }, frame: deepFrame(13, 9.6, 0.5, 0.5), tall: deepFrame(8.6, 12) },
    { say: "The wave pushes plus one way and minus the other, so the molecule turns. Then the push flips, and flips back, 2.45 billion times a second. (Slowed down five billion times.)", at: "bl", on: "edge", set: { deep: 1, force: 1 }, frame: deepFrame(46, 26, 0.5, 0.55), tall: deepFrame(29, 42) },
    { say: "Turning molecules knock into their neighbors.\nThat makes the soup hot.", size: "l", at: "bl", on: "edge", set: { deep: 1, force: 1, heat: 1 }, frame: deepFrame(72, 44), tall: deepFrame(38, 54) },
    { say: "From above, with the lid cut off. The waves bounce between metal walls, and in places 6 centimeters apart they never move. The soup stays cooler there.", at: "r", set: { yaw: -24, pitch: 58, stand: 1, warm: 1 }, frame: [-216, -204, 566, 410], tall: [-232, -250, 330, 450] },
    { say: "The turning table carries most spoonfuls through the strong places and the still ones.", at: "l", set: { yaw: -24, pitch: 58, warm: 1, turn: 300 }, frame: [-288, -140, 330, 220], tall: [-164, -190, 200, 290] },
    { say: "Air and most china have next to nothing that a wave can turn, and metal throws it back. Water keeps turning, so the soup gets hot. The soup then heats the bowl, so the bowl can burn you too.", at: "r", set: { yaw: -30, pitch: 34, warm: 1, turn: 360, on: 0.55, steam: 1 }, frame: [-214, -240, 500, 356], tall: [-190, -300, 280, 410] },
  ],
  play: { say: "Turn the table by hand and smear the cold patches away. One ring stays cooler. Then put in ice, whose molecules hold each other still.", at: "l", set: { yaw: -24, pitch: 62, warm: 1, turn: 20, stand: 0, on: 1, steam: 0 }, frame: [-290, -160, 366, 260], tall: [-178, -200, 232, 330] },
  handles: [{ key: "turn", keeps: true, min: 0, max: 360, label: "Turning table, in degrees", from: 8, at: (s) => { const a = rad(s.turn - 60); return view(s).p([MID[0] + 112 * Math.cos(a), MID[1] + 112 * Math.sin(a), F + 6]); }, drag: (p, s) => { const w = view(s), o = w.p([MID[0], MID[1], F + 6]), x = w.p([MID[0] + 1, MID[1], F + 6]), y = w.p([MID[0], MID[1] + 1, F + 6]), a = [x[0] - o[0], x[1] - o[1]], b = [y[0] - o[0], y[1] - o[1]], d = [p[0] - o[0], p[1] - o[1]], D = a[0] * b[1] - a[1] * b[0], t = (Math.atan2((a[0] * d[1] - a[1] * d[0]) / D, (d[0] * b[1] - d[1] * b[0]) / D) * 360) / TAU + 60; return clamp(s.turn + mod(t - s.turn + 180, 360) - 180, 0, 360); }, value: (s) => { const [lo, hi] = even(s.turn); return s.ice > 0.5 ? "Ice in the bowl. It hardly warms anywhere" : `Turned by ${Math.round(s.turn)} degrees. The coolest spoonful has met ${Math.round((100 * lo) / hi)} percent as much of the wave as the hottest`; } }],
  buttons: [{ name: "ice", label: "Put in ice", from: 8, lasts: 1.4, set: { ice: 1 }, says: "A block of ice lies in the bowl. The wave passes through it, and it hardly warms" }, { name: "soup", label: "Put in soup", from: 8, lasts: 1.4, set: { ice: 0 }, says: "Soup is back in the bowl, hot in patches" }],
  draw(g, s, env) {
    g.seen = env.view; const { look: K, t } = env, w = view(s, g), swing = Math.sin(TAU * SWING * t), flicker = 0.45 + 0.55 * Math.abs(swing), c = top(s), cut = s.pitch > 28, deep = smooth(clamp(s.deep));
    g.flood(K.ground); g.glow([-40, -40], 460, mix(K.ground, K.shell, 0.3), 0.4);
    const [x0, y0, x1, y1] = env.view, far = Math.hypot(Math.max(c[0] - x0, x1 - c[0]), Math.max(c[1] - y0, y1 - c[1]));
    if (deep < 0.12 || open(deep) * lerp(Math.sin(rad(s.pitch)), 1, deep) < far) {
      if (!cut) { const o = w.p([0, 0, 0]); g.with({ blend: "multiply" }, () => g.poly(round(-250, -190, 268, 172, 30, 8).map(([x, y]) => w.p([x + 14, y - 12, 0])), { fill: K.shadow, alpha: 0.42 })); g.shadow([o[0] + 6, o[1] + 40], 330, 120, 0.4); oven(w, K, { swing: flicker, turn: 20 }); w.done(); if (s.waves > 0) this.waves(g, w, K, s, t); }
      else this.open(g, w, K, s, t, flicker);
    }
    if (deep > 0) this.water(g, K, s, t, c, deep, swing);
  },
  /** Three waves crossing the box from the right. Two run on through the air to the far wall. The lowest goes through the china as if it were not there and dies away in the soup. */
  waves(g, w, K, s, t) {
    const hole = round(RX, F, RX + RW, F + OVEN.room[4], 14, 8).map(([x, z]) => w.p([x, -OVEN.size[1] / 2, z])), x1 = RX + RW, tint = mix(K.field, K.ink, 0.12); g.with({ clip: hole }, () => {
      [[F + 146, 15, 0.3], [F + 94, 15, 0], [F + 25, 13, 0.55]].forEach(([z, high, late], n) => {
        const u = smooth(clamp(s.waves * 1.5 - 0.25 * n)), wall = MID[0] + 57, soak = (x) => (n < 2 || x > wall ? 1 : Math.exp((x - wall) / 34)), end = lerp(x1, n < 2 ? RX : MID[0] - 50, u), N = Math.max(2, Math.round((x1 - end) / 2)); if (u <= 0) return;
        const at = (i) => { const x = lerp(x1, end, i / N); return [w.p([x, MID[1], z + high * soak(x) * Math.sin(TAU * (SWING * t + x / (2 * HALF) + late))]), x]; }, pts = range(N + 1, at), base = [w.p([x1, MID[1], z]), w.p([end, MID[1], z])];
        if (n < 2) { thread(g, K, pts.map((p) => p[0]), { thick: 2.6, glow: 1.7, color: tint }); return; }
        g.glow(w.p([MID[0] + 30, MID[1], z]), 40, K.shell, 0.5 * u);
        const out = pts.filter((p) => p[1] >= wall - 2).map((p) => p[0]), inside = pts.filter((p) => p[1] <= wall).map((p) => p[0]); if (out.length > 1) thread(g, K, out, { thick: 2.6, glow: 1.7, color: tint });
        if (inside.length > 1) g.line(inside, { stroke: g.linear(inside[0], base[1], [[0, tint], [0.75, alpha(mix(tint, K.shell, 0.7), 0.8)], [1, alpha(K.shell, 0)]]), thick: 3, cap: "round", join: "round" });
      }); });
  },
  /** Steam over the bowl: soft ribbons that rise, sway and thin out. */
  steam(g, w, K, s, t) {
    [[-26, 14, 150, 0.1], [4, -16, 196, 0.45], [30, 18, 128, 0.8]].forEach(([x, y, tall, late], n) => { const pts = range(26, (i) => { const u = i / 25; return w.p([MID[0] + x + (4 + 15 * u) * Math.sin(TAU * (0.9 * u - 0.16 * t + late)), MID[1] + y, F + 40 + tall * u * smooth(s.steam)]); });
      const a = pts[0], b = pts.at(-1); for (const [thick, k] of [[30, 0.05], [19, 0.07], [10, 0.1], [4, 0.16]]) g.line(pts, { stroke: g.linear(a, b, [[0, alpha(K.ink, 0)], [0.16, alpha(K.ink, k * s.steam)], [0.55, alpha(K.ink, 0.8 * k * s.steam)], [1, alpha(K.ink, 0)]]), thick: thick * (1 + 0.12 * n), cap: "butt", join: "round" }); });
  },
  /** Inside the soup. The soup's own surface opens until it fills the page. */
  water(g, K, s, t, c, deep, swing) {
    const flat = Math.sin(rad(s.pitch)), R = open(deep), wide = R * lerp(flat, 1, deep), cold = mix(K.ground, K.graphite, 0.62), hot = mix(shade(K.coral, -0.62), K.ground, 0.2), soup = mix(mix(K.coral, cold, smooth(clamp((deep - 0.35) * 2.2))), hot, 0.85 * s.heat * smooth(clamp((deep - 0.35) * 2.2)));
    g.ellipse(c, R, wide, { fill: g.radial(c, R, [[0, shade(soup, 0.1)], [0.7, soup], [1, shade(soup, -0.22)]]), alpha: smooth(clamp(deep * 11)) }); const [vx0, vy0, vx1, vy1] = g.seen ?? [0, 0, 0, 0], reach = Math.max((vx1 - vx0) / 100, (vy1 - vy0) / 76) / (1 + 1.7 * (1 - s.crowd)), gone = clamp(Math.log(Math.max(1, reach)) / 1.45), near = clamp((deep - 0.3) * 5) * clamp(1 - 2 * gone); if (deep <= 0.3 || gone >= 1) return; // the molecules end 50 to each side, so they thin out from the edge inward before the camera can see where they stop
    g.with({ clip: range(80, (i) => [c[0] + R * Math.cos((i / 80) * TAU), c[1] + wide * Math.sin((i / 80) * TAU)]) }, () => this.crowd(g, K, s, t, c, near, swing, gone));
  },
  crowd(g, K, s, t, c, near, swing, gone) {
    const [vx0, vy0, vx1, vy1] = g.seen;
    if (s.heat > 0) g.glow(c, 46, K.coral, 0.65 * s.heat * (1 - gone));
    // the push, as fine lines across the page with arrowheads that turn around
    if (s.force > 0) for (let i = -7; i <= 7; i++) { const y = c[1] + i * 6.9 + 3.4; g.line([[c[0] - 80, y], [c[0] + 80, y]], { stroke: K.field, width: 1, alpha: 0.34 * s.force * near }); for (let j = -5; j <= 5; j++) { const x = c[0] + j * 15.4 + (i % 2 ? 7 : 0), z = 1.7 * swing; g.poly([[x + z, y], [x - z * 0.6, y - z * 0.6], [x - z * 0.6, y + z * 0.6]], { fill: K.field, alpha: 0.95 * s.force * near }); } }
    const at = WATER.map(({ p, rest }, i) => { const j = 1.15 * s.heat, q = (k) => Math.sin(TAU * (0.7 + 0.9 * hash(i, k)) * t * 1.6 + TAU * hash(i, k + 5)); const one = i ? 1 : 0; const out = 1 + 1.7 * (1 - s.crowd); return { x: c[0] + p[0] * out + j * q(11), y: c[1] + p[1] * out + j * q(12), a: lerp(rest, rest > 90 ? 180 : 0, s.force * (i === 71 ? 1 : 0.3)) + s.force * (rest > 90 ? -1 : 1) * 62 * Math.sin(TAU * SWING * t - 0.35) + s.heat * 26 * q(13) + (1 - s.force) * 5 * q(14), k: smooth(clamp((1 - 0.6 * Math.max(Math.abs(p[0]) / 50, Math.abs(p[1]) / 38) - 1.3 * gone) / 0.35)) * (one ? clamp((s.deep - 0.3) * 5) : 1) }; });
    // flashes where two of them knock together
    if (s.heat > 0) for (let i = 0; i < at.length; i++) for (const n of [1, 11, 12]) { const b = at[i + n]; if (!b) continue; const d = Math.hypot(b.x - at[i].x, b.y - at[i].y), k = clamp((6.7 - d) / 1.3) * s.heat * Math.min(at[i].k, b.k); if (k > 0 && d > 1) g.glow([(at[i].x + b.x) / 2, (at[i].y + b.y) / 2], 4.2, mix(K.coral, K.shell, 0.6), 0.95 * k); }
    for (const m of at) if (m.k > 0.01 && m.x > vx0 - 6 && m.x < vx1 + 6 && m.y > vy0 - 6 && m.y < vy1 + 6) this.molecule(g, K, m, m.k * clamp((s.deep - 0.3) * 5));
  },
  /** One oxygen with two hydrogens, 104.5 degrees apart. a is the lean of its plus end, in degrees from straight up. */
  molecule(g, K, { x, y, a }, k) {
    const O = 2.42, H = 1.62, D = 2.12, ball = (c, r, color, sign) => { g.circle([c[0], c[1]], r, { fill: g.radial([c[0] - r * 0.35, c[1] - r * 0.4], r * 1.5, [[0, mix(color, K.ink, 0.5)], [0.4, color], [1, shade(color, -0.42)]]), stroke: K.edge, width: 1.1 }); const u = r * 0.42; g.line(sign > 0 ? [[[c[0] - u, c[1]], [c[0] + u, c[1]]], [[c[0], c[1] - u], [c[0], c[1] + u]]] : [[c[0] - u, c[1]], [c[0] + u, c[1]]], { stroke: K.edge, thick: r * 0.17, cap: "round" }); };
    g.with({ alpha: k }, () => { const up = rad(a - 90); g.circle([x + 0.5, y + 0.8], O * 1.15, { fill: K.shadow, alpha: 0.3 }); ball([x - 0.75 * Math.cos(up), y - 0.75 * Math.sin(up)], O, K.charge, -1); for (const m of [-1, 1]) ball(polar(D, up + (m * rad(104.5)) / 2, [x, y]), H, K.coral, 1); });
  },
  /** The oven with everything above the bowl cut away. */
  open(g, w, K, s, t, flicker) {
    const Z = F + 62, [W, D] = OVEN.size, q = (x, y, z) => w.p([x, y, z]), x1 = RX + RW, y1 = RY + RD, body = mix(K.silicon, K.ground, 0.42), white = mix(K.shell, K.field, 0.5), quad = (a, b, z0, z1) => [q(...a, z0), q(...b, z0), q(...b, z1), q(...a, z1)], pow = s.on;
    g.with({ blend: "multiply" }, () => g.poly(round(-W / 2, -D / 2, W / 2, D / 2, 20, 6).map(([x, y]) => q(x + 16, y - 16, 0)), { fill: K.shadow, alpha: 0.5 }));
    g.poly(quad([-W / 2, -D / 2], [W / 2, -D / 2], 0, Z), { fill: w.tone([0, -1, 0], body, 0.15), stroke: K.edge, width: 1.3 }).poly(quad([W / 2, -D / 2], [W / 2, D / 2], 0, Z), { fill: w.tone([1, 0, 0], body, 0.15), stroke: K.edge, width: 1.3 });
    const ring = (x, y, a, b) => [q(x, y, Z), q(a, y, Z), q(a, b, Z), q(x, b, Z)], outer = ring(-W / 2, -D / 2, W / 2, D / 2); g.poly(outer, { fill: shade(K.graphite, -0.25), stroke: K.edge, width: 1.3 });
    // the works beside the cooking space: the tube that makes the waves, with its cooling fins, and a transformer
    const block = (x, y, a, b, h, c) => { g.poly([q(x, b, h), q(a, b, h), q(a, y, h), q(x, y, h)], { fill: w.tone([0, 0, 1], c), stroke: K.edge, width: 1 }); g.poly(quad([x, y], [a, y], F, h), { fill: w.tone([0, -1, 0], c), stroke: K.edge, width: 1 }).poly(quad([a, y], [a, b], F, h), { fill: w.tone([1, 0, 0], c), stroke: K.edge, width: 1 }); };
    g.with({ clip: ring(x1 + 6, -D / 2 + 6, W / 2 - 6, D / 2 - 6) }, () => { g.poly([q(x1, -D / 2, F), q(W / 2, -D / 2, F), q(W / 2, D / 2, F), q(x1, D / 2, F)], { fill: shade(K.graphite, 0.04) }); block(x1 + 6, 34, x1 + 34, 86, F + 34, K.silicon); block(x1 + 40, 26, x1 + 106, 94, F + 40, K.copper); for (let i = 0; i < 7; i++) g.line([q(x1 + 44 + 9.5 * i, 30, F + 40.5), q(x1 + 44 + 9.5 * i, 90, F + 40.5)], { stroke: shade(K.copper, -0.45), thick: 2.4 }); block(x1 + 34, -110, x1 + 104, -48, F + 44, shade(K.silicon, -0.3)); block(x1 + 48, -120, x1 + 90, -38, F + 36, K.copper); });
    // the cooking space, seen through its opening
    g.with({ clip: ring(RX, RY, x1, y1) }, () => {
    const floor = [q(RX, RY, F), q(x1, RY, F), q(x1, y1, F), q(RX, y1, F)], lit = lerp(-0.62, -0.36, pow);
    g.poly(floor, { fill: shade(w.tone([0, 0, 1], white), lit * 1.1), stroke: K.edge, width: 0.9 }).poly(quad([RX, y1], [x1, y1], F, Z), { fill: shade(w.tone([0, -1, 0], white), lit * 1.4), stroke: K.edge, width: 0.9 }).poly(quad([RX, RY], [RX, y1], F, Z), { fill: shade(w.tone([1, 0, 0], white), lit * 1.8), stroke: K.edge, width: 0.9 });
    const disc = (r, z, n = 72) => range(n, (i) => q(MID[0] + r * Math.cos((i / n) * TAU), MID[1] + r * Math.sin((i / n) * TAU), z));
    g.with({ clip: [...floor.slice(0, 2), q(x1, y1, F), q(x1, y1, Z), q(RX, y1, Z), q(RX, RY, Z)] }, () => {
      g.poly(disc(128, F), { fill: K.shadow, alpha: 0.3 }).poly(disc(126, F + 5), { fill: mix(K.glass, white, 0.35), alpha: 0.4, stroke: K.glass, width: 1.2 }).poly(disc(100, F + 5), { stroke: K.glass, width: 0.9, alpha: 0.5 });
      for (let i = 0; i < 12; i++) { const a = rad(30 * i + s.turn); g.line([q(MID[0] + 101 * Math.cos(a), MID[1] + 101 * Math.sin(a), F + 5), q(MID[0] + 122 * Math.cos(a), MID[1] + 122 * Math.sin(a), F + 5)], { stroke: K.glass, width: 1.2, alpha: i ? 0.5 : 1 }); }
      const e = Math.abs(w.eye[2]); g.with({ blend: "screen" }, () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const p = q(RX + 30.5 + 61 * i, RY + 30.5 + 61 * j, F + 6), k = pow * flicker; g.with({ at: p, scale: [1, e] }, () => g.circle([0, 0], 31, { fill: g.radial([0, 0], 31, [[0, alpha(shade(K.field, 0.35), 0.95 * k)], [0.4, alpha(K.field, 0.6 * k)], [1, alpha(K.field, 0)]]) })); } });
    });
    // the bowl, with the soup colored by how much of the wave each piece of it has met
    const p0 = q(MID[0], MID[1], F + 5); g.shadow([p0[0] + 8, p0[1] + 8], 74, 62, 0.55); bowl(w, K, { at: [MID[0], MID[1], F + 5], r: 72, soup: false }); w.done();
    const h = F + 39, P = (r, a) => { const b = a + rad(s.turn); return q(MID[0] + r * Math.cos(b), MID[1] + r * Math.sin(b), h); }, heat = [mix(K.board, K.graphite, 0.45), mix(K.coral, K.graphite, 0.5), K.coral, mix(K.coral, K.shell, 0.72)], icy = [mix(K.glass, K.ground, 0.42), mix(K.glass, K.ground, 0.3)];
    g.poly(disc(SOUP + 0.8, h), { fill: K.coral, stroke: K.edge, width: 1.2 }); const E = 0.012; if (s.deep < 0.2) for (let i = RINGS - 1; i >= 0; i--) for (let j = 0; j < SLICES; j++) { const a = (j / SLICES) * TAU - E, b = ((j + 1) / SLICES) * TAU + E, r0 = Math.max(0, (i / RINGS) * SOUP - 0.4), r1 = ((i + 1) / RINGS) * SOUP + 0.2, v = clamp((warmth(i, j, s.turn) - 0.1) / 0.8), c = mix(mix(K.coral, ramp(heat, v), s.warm), ramp(icy, v), s.ice); g.poly([P(r0, a), P(r1, a), P(r1, b), P(r0, b)], { fill: c }); }
    if (s.ice > 0) for (let i = 0; i < 9; i++) { const a = P(SOUP * (0.2 + 0.7 * hash(i, 4)), i * 2.1), b = P(SOUP * (0.2 + 0.7 * hash(i, 6)), i * 2.1 + 0.9); g.line([a, b], { stroke: K.ink, width: 1.3, alpha: 0.7 * s.ice }); }
    if (s.ice < 1) for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6, c = P(30 + 9 * i, a), u = P(30 + 9 * i + 13, a + 0.1), v = P(30 + 9 * i, a + 0.24); g.poly([c, [lerp(c[0], u[0], 0.5) + (v[0] - c[0]) * 0.6, lerp(c[1], u[1], 0.5) + (v[1] - c[1]) * 0.6], u, [lerp(c[0], u[0], 0.5) - (v[0] - c[0]) * 0.6, lerp(c[1], u[1], 0.5) - (v[1] - c[1]) * 0.6]], { fill: K.board, stroke: K.edge, width: 0.9, alpha: 1 - s.ice }); }
    g.line(range(16, (i) => P(SOUP * 0.93, rad(-s.turn) + 2.0 + i * 0.045)), { stroke: K.ink, thick: 2.4, alpha: 0.45, cap: "round" });
    // the wave between the side walls. It swings, and its still points stay where they are.
    if (s.stand > 0) { const y = RY + HALF * 4.5, z = F + 30, a = [RX, y, z], b = [x1, y, z], still = range(6, (i) => q(RX + HALF * i, y, z)), pts = (k) => waveLine(w, a, b, 30 * k * s.stand, (d) => Math.sin((Math.PI * d) / HALF), 3);
      g.poly([...pts(1), ...pts(-1).reverse()], { fill: K.field, alpha: 0.2 * s.stand }).line([q(...a), q(...b)], { stroke: K.field, width: 1, alpha: 0.6 * s.stand }); g.beam(pts(Math.sin(TAU * SWING * t + 0.4)), mix(K.field, K.ink, 0.3), { thick: 3, glow: 1.4, alpha: s.stand });
      for (const p of still) g.circle(p, 3.6 * s.stand, { fill: K.shell, stroke: K.edge, width: 1 }); }
    });
    // the thin metal walls, cut through
    g.poly([outer, ring(-W / 2 + 6, -D / 2 + 6, W / 2 - 6, D / 2 - 6)], { fill: mix(body, K.ink, 0.35), rule: "evenodd", stroke: K.edge, width: 1.1 }).poly([ring(RX - 7, RY - 7, x1 + 7, y1 + 7), ring(RX, RY, x1, y1)], { fill: mix(white, K.ink, 0.3), rule: "evenodd", stroke: K.edge, width: 1.1 });
    if (s.stand > 0) { const y = RY + HALF * 4.5 - 30, u = q(RX + 1.5, y, F + 6), v = q(RX + HALF, y, F + 6), m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; g.with({ alpha: s.stand }, () => g.line([[u, v], ...[1.5, HALF].map((x) => [q(RX + x, y - 7, F + 6), q(RX + x, y + 7, F + 6)])], { stroke: K.ink, width: 1.8, alpha: 0.9 }).label("6 cm", [m[0] - 5 * g.px, m[1] + 21 * g.px], { size: 17, bold: true, halo: mix(K.ground, K.field, 0.2) })); }
    if (s.steam > 0) this.steam(g, w, K, s, t);
  },
  notes: {
    answer: "A water molecule has a plus end and a minus end. The waves in the oven push the two in opposite directions and flip billions of times a second, so the molecules turn back and forth and knock into each other. That makes the food hot. Air and most china have almost nothing the waves can turn, and the metal walls throw them back.",
    meet: [["The hot middle that isn't", "Waves heat the outer part of thick food. The middle warms up later, from the outside in, and that is why packages tell you to let food stand."], ["Popcorn", "Percy Spencer noticed the effect by accident in 1945. The first food he cooked with it on purpose was popcorn."], ["Defrosting", "Ice hardly heats, but the first drops of water do. The oven pauses again and again so that the heat can even out."], ["The mesh in the door", "The holes let light out and keep the waves in, because a wave 12 centimeters long can't get through a hole of 1 or 2 millimeters."]],
    number: ["6 cm", "From one still place to the next: half the length of the wave, which is 12.2 centimeters."],
    wrong: ["A microwave oven cooks food from the inside out.", "The waves reach only the outer few centimeters. The middle of thick food is heated by the hot food around it, as in any oven."],
    about: { name: "Microwave oven", wiki: "https://en.wikipedia.org/wiki/Microwave_oven" }, see: ["devices/antenna", "cooking/conduction", "electricity/static-charge"],
  },
};
