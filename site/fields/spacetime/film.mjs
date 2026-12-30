// The Spacetime page: one clock goes for a trip and comes home. A flash of light bounces between its two mirrors, every hit is a tick, and every
// tick sends out a ring of light. The ember slice on its dial is the time it has lost against a clock that stayed.
// Everything lies on one sheet (x right, y away, z up). The camera looks at the clock and moves with it.
import { alpha } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, mod, part, polar, rad, range, smooth, through } from "../../engine/math.mjs";
import { HOP, blackHole, galaxy, lightClock, mirrors, pair, rings, sheet, slow, star, stars, wave, well, zigzag } from "./parts.mjs";

// ---- The places on the way
const SUN = well({ at: [2300, -900], rs: 60, r: 150, out: 700 }), HOLE = well({ at: [1200, -2600], rs: 150, out: 1100 }), DUO = { at: [-1300, -2700], apart: 190, wide: 330, high: 30, out: 1300 }, EDGE = 50, WILD = [-1300, -620];
const ORBIT = 324, BRINK = 200, RIM = 590, near = (W, r, deg) => polar(r, rad(deg), W.at), LOOP = (TAU * ORBIT) / (HOP * Math.sqrt(SUN.rs / 2 / ORBIT)); // seconds for one turn around the star, from Kepler
const surf = ([x, y]) => SUN.z(Math.hypot(x - SUN.at[0], y - SUN.at[1])) + HOLE.z(Math.max(HOLE.rs, Math.hypot(x - HOLE.at[0], y - HOLE.at[1])));
const STOPS = [[0, 0], [760, 0], [1240, 0], near(SUN, ORBIT, 190), near(SUN, ORBIT, 224), near(HOLE, 600, 207), near(HOLE, BRINK, 158), [-1000, -3130], WILD, [74, 0]];
const WAY = through(STOPS, 24), along = (d) => { const f = clamp(d / (STOPS.length - 1)) * (WAY.length - 1), i = Math.min(WAY.length - 2, Math.floor(f)); return [lerp(WAY[i][0], WAY[i + 1][0], f - i), lerp(WAY[i][1], WAY[i + 1][1], f - i)]; };
const GROW = Math.LN2 / 20; // how much space grows in one tick, so it doubles in 20
const LOOKS = 100, EYE = 300; // how large, and how high, the black hole is drawn when we see it as it looks
const FAR = range(9, (i) => ({ p: polar(250 * 2 ** ((i * 0.618) % 1), i * 2.399 + 0.9), r: 42 + 120 * hash(i, 5) ** 2, turn: hash(i, 6) * 360, lean: 10 + hash(i, 7) * 60, seed: 1 + (i % 6), arms: i % 4 ? 2 : 3 }));

// ---- Loops that can be scrolled into and out of: k is how much of the loop is running
const cycle = (t, long, k) => part(mod(t / long, 1), 1 - k, 1), swing = (t, long, k) => (mod(t / long + 0.5, 1) - 0.5) * k;
const box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h], look = (x, y, z, pitch) => ({ ox: x, oy: y, oz: z, pitch });
/** Look at a fixed place while the clock is at stop d. */
const facing = (d, x, y, z, pitch) => look(x - STOPS[d][0], y - STOPS[d][1], z - surf(STOPS[d]), pitch);
// minutes gone by at home, and on the clock itself
const TIME = [[0, 0], [5, 4], [10, 8], [20, 16.5], [30, 25], [36, 30], [46, 35], [49, 38], [52, 41], [60, 45]], at = (i) => ({ d: i, home: TIME[i][0], own: TIME[i][1] }), REST = { v: 0, run: 0, rate: 1, orbit: 0, cloth: 1, disc: 0, ring: 0, zig: 0, wave: 0, grow: 0, twin: 0, rim: 0, climb: 0, reach: 1000, hush: 0 };

export default {
  flow: true, live: true, still: 2.62, cover: 0, thumb: 0,
  ask: "In empty space, light always travels at one speed. Hold on to that and time itself has to give.",
  opening: { ...at(0), ...look(0, 0, 118, 24), ...REST },
  frame: box(500, 330), tall: box(260, 330),
  title: { set: { ring: 1, hush: 1 }, frame: box(330, 292), tall: box(230, 330), room: [0.24, 0.06, 0.96, 0.97] },
  stops: [
    { stop: "Moving fast", say: "The clock races off. Its rings of light still grow at one speed, so they crowd up in front of it and trail out behind.", go: 0, set: { ...at(1), ...look(-110, 0, 96, 21), v: 0.6, run: 1, rate: 0.8, ring: 1 }, frame: box(860, 430, 0, 0), tall: box(480, 560), at: "tl", room: [0.02, 0.31, 0.98, 1] },
    { say: "Between the mirrors, the flash now has to run along a slope. That is a longer way at the same speed, so each tick takes longer. The red slice is the time lost.", set: { ...at(2), ...look(-92, 0, 134, 7), v: 0.6, run: 1, rate: 0.8, zig: 1, ring: 0.5 }, frame: box(470, 310), tall: box(250, 320, 30), at: "bl" },
    { stop: "Bending", say: "A heavy star bends space and time around it. Nobody steers the clock, and still it goes around.", go: 1, set: { ...at(3), ...facing(3, ...SUN.at, -40, 42), rate: 0.85, orbit: 1 }, frame: box(860, 660), tall: box(780, 860, -70), at: "l" },
    { say: "Deep in the dip, time itself runs slower. The clock up on the rim has reached 30 minutes. This one is five behind, and two of those it lost to speed on the way here.", set: { ...at(4), ...look(0, 0, 150, 20), rate: 0.85, rim: 1 }, frame: box(860, 400, 20, 10), tall: box(590, 620, -105), at: "tr" },
    { stop: "Extremes", say: "Pack a star into a small enough ball and even light cannot get out. Bent light shows the far side of its glowing gas, over the top and underneath.", go: 2, set: { ...at(5), ...facing(5, ...HOLE.at, EYE, 9), rate: 0.85, cloth: 0, disc: 1 }, frame: box(1700, 1000), tall: box(1120, 1240, -40), at: "tl", room: [0.27, 0.15, 1.13, 1.09] },
    { say: "Near the brink the clock runs at half speed, seen from far away. Its light climbs out stretched and red.", set: { ...at(6), ...look(60, 60, 60, 46), rate: 0.5, climb: 1 }, frame: box(900, 640, 0, 60), tall: box(620, 760), at: "bl", room: [0.2, 0.05, 1, 0.98] },
    { say: "Two heavy stars circle each other and shake space itself. Each ripple squeezes and stretches the clock, drawn here far more than it really does.", set: { ...at(7), ...look(-120, 200, 60, 38), wave: 1 }, frame: box(1100, 720), tall: box(760, 900), at: "l" },
    { say: "Space is growing between all the far galaxies at once. They drift apart, and light stretches on the way between them, redder the farther it goes.", set: { ...at(8), ...look(0, 0, 80, 40), grow: 1, ring: 1 }, frame: box(1200, 760), tall: box(800, 940), at: "br" },
    { say: "Home again, beside a clock that never left. An hour went by here, and only 45 minutes for the traveler. Both clocks are right.", set: { ...at(9), ...look(-74, 0, 132, 14), twin: 1, ring: 0.5 }, frame: box(420, 300), tall: box(280, 340), at: "bl" },
  ],
  draw(g, s, env) {
    const { look: K, t, view } = env, seen = part(s.cloth, 0.45, 1), w0 = space(g, { yaw: 0, pitch: s.pitch }), base = along(s.d);
    // the camera follows the clock's place on the way, and the small live movements happen in front of it
    const eye = [base[0] + s.ox, base[1] + s.oy, surf(base) + s.oz], o = w0.p(eye), w = space(g, { yaw: 0, pitch: s.pitch, at: [-o[0], -o[1]] });
    let p = base; if (s.orbit > 0) { const q = Math.atan2(base[1] - SUN.at[1], base[0] - SUN.at[0]) + TAU * swing(t, LOOP, s.orbit); p = polar(Math.hypot(base[0] - SUN.at[0], base[1] - SUN.at[1]), q, SUN.at); }
    const duo = pair({ ...DUO, turn: mod(t / 10 + 0.42, 1), high: DUO.high * s.wave }), here = (x, y, r) => { const q = w.p([x, y, 0]); return q[0] > view[0] - r && q[0] < view[2] + r && q[1] > view[1] - r && q[1] < view[3] + r; };
    const beat = (mod(t / 40 + 0.5, 1) - 0.5) * 40, ticks = beat * s.rate, h = s.wave * duo.h(...p), foot = [p[0], p[1], surf(p) + duo.z(...p)];
    stars(g, K, { alpha: 1 - seen });
    // ---- the sheet
    const size = 2 ** cycle(t, 20, s.grow), cloth = { center: eye, reach: s.reach, alpha: seen, scale: size, shift: [WILD[0] * (1 - size) - HOP * cycle(t, HOP / 72, s.run), WILD[1] * (1 - size)], minor: s.grow > 0.01 ? lerp(1, size - 1, s.grow) : undefined };
    const rough = s.wave > 0.01 && here(...DUO.at, DUO.out);
    sheet(w, K, { ...cloth, wells: [SUN, HOLE].filter((W) => here(...W.at, W.out)), area: rough ? [EDGE, -1e5, 1e5, 1e5] : undefined }); if (rough) sheet(w, K, { ...cloth, waves: duo, area: [-1e5, -1e5, EDGE, 1e5] });
    // ---- heavy things
    if (here(...SUN.at, 700) && s.cloth > 0.13) star(w, K, { at: [...SUN.at, SUN.z(0) + SUN.R], r: SUN.R, t, alpha: smooth(part(s.cloth, 0.12, 0.4)) });
    if (rough) for (const q of duo.stars) star(w, K, { at: [...q, 52], r: 52, t, alpha: Math.min(1, s.wave * 2) });
    if (s.disc > 0.01) w.paint([...HOLE.at, EYE], () => blackHole(g, K, { at: w.p([...HOLE.at, EYE]), rs: LOOKS, pitch: Math.max(6, s.pitch), t, alpha: s.disc }), { layer: -1 });
    if (s.grow > 0.01) for (const f of FAR) for (const k of [-2, -1, 0, 1, 2]) { const q = f.p.map((c) => c * 2 ** k * size), d = Math.hypot(...q), a = s.grow * smooth((d - 190) / 160) * smooth((1500 - d) / 300); if (a > 0.01) galaxy(w, K, { at: [WILD[0] + q[0], WILD[1] + q[1], 6], r: f.r, turn: f.turn, lean: f.lean, arms: f.arms, seed: f.seed, stretch: 1 + (GROW * d) / HOP, alpha: a, layer: -2 }); }
    // ---- the clock, and the light it gives
    const G = { at: foot, ticks, v: s.v }, ring = { count: 6, strength: s.ring * 0.8, grow: s.grow * GROW };
    rings(w, K, { ...G, ...ring });
    // the rings go dim where the title stands
    if (s.hush > 0.01 && !env.tall) { const [x0, y0, x1, y1] = view, W = x1 - x0, H = y1 - y0, c = [x0 + 0.13 * W, y0 + 0.86 * H], dim = (a) => alpha(K.ground, a * s.hush); w.paint(foot, () => g.rect(x0, y0, W, H, { fill: g.radial(c, 0.3 * W, [[0, dim(0.92)], [0.55, dim(0.8)], [1, dim(0)]]) }), { layer: -2 }); }
    w.paint(foot, () => g.with({ at: w.p(foot), scale: [1, Math.max(0.12, w.eye[2])] }, () => g.glow([0, 0], 210, K.light, 0.2)), { layer: -1 });
    if (s.orbit > 0.01) { const r = Math.hypot(p[0] - SUN.at[0], p[1] - SUN.at[1]), a = Math.atan2(p[1] - SUN.at[1], p[0] - SUN.at[0]), z = SUN.z(r) + 2; w.paint(foot, () => range(48, (i) => g.line(range(4, (m) => w.p([...polar(r, a - ((i + m / 3) / 48) * TAU * 0.94, SUN.at), z])), { stroke: K.bone, thick: 4 * (1 - i / 60), alpha: 0.85 * s.orbit ** 3 * (1 - i / 48) ** 1.3, cap: "butt" })), { layer: -2 }); }
    const out = part(s.climb, 0.55, 1); if (out > 0.01) { const a = Math.atan2(p[1] - HOLE.at[1], p[0] - HOLE.at[0]), r = (u) => BRINK + 26 + u * 760; w.paint(foot, () => g.with({ alpha: out }, () => wave(g, K, range(80, (i) => w.p([...polar(r(i / 79), a, HOLE.at), HOLE.z(r(i / 79)) + 60 * (1 - i / 79)])), { length: 30, stretch: (u) => HOLE.hover(r(u)) / HOLE.hover(BRINK), amp: 13, phase: beat * 1.5, thick: 3.4 })), { layer: -1 }); }
    if (s.zig > 0) { const step = (HOP * s.v) / slow(s.v), f = mod(ticks, 1); for (let i = 5; i >= 0; i--) mirrors(w, K, { at: [foot[0] - (i + f) * step, foot[1], foot[2]], squash: slow(s.v), alpha: 0.42 * s.zig * clamp(1 - (i + f) / 6) * clamp((i + f) * 1.6), layer: 1 }); zigzag(w, K, { ...G, hits: 6, alpha: 0.9 * s.zig, layer: 2 }); }
    // clocks that stayed: one on the rim of the dip, one at home
    // the first glides in along the rim and is left behind, passing below us. The other has stood at home all the time, and the camera finds it there
    const stay = (q) => here(...q, 420) && lightClock(w, K, { at: [...q, surf(q)], ticks: beat, hand: s.home / 60, layer: q[1] < p[1] - 1 ? 3.5 : 2.5 }), gone = 1 - s.rim, rim = near(SUN, RIM + (s.d < 4 ? 1500 * smooth(gone) : 0), 196);
    if (s.rim > (s.d < 4 ? 0.01 : 0.5)) stay([rim[0], rim[1] - (s.d < 4 ? 0 : 3200 * smooth(part(gone, 0, 0.4)))]); if (s.twin > 0.01) stay([-74, 0]);
    lightClock(w, K, { at: foot, ticks, hand: s.own / 60, lost: (s.home - s.own) / 60, squash: slow(s.v) * (1 + 0.3 * h), tall: 1 - 0.3 * h, layer: s.orbit > 0 && p[1] > SUN.at[1] ? undefined : 3 });
    w.done();
  },
};
