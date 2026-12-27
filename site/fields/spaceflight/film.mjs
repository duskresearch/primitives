// The Spaceflight page: one launch around one small planet. The orange ship leaves from the top of the world, goes once around clockwise, and comes down
// beside the place it left. The Earth's middle is [0, 0] and the pad is at [0, -3000]. Every circle and ellipse is computed from gravity, so on
// "Getting around" the ship, the station and the pale ship on the low circle are where they would really be.
import { P, add, clamp, dist, hash, lerp, mod, part, phase, polar, range, smooth, spread, sub, through, unit, TAU } from "../../engine/math.mjs";
import { DOCKED, STACK, alpha, astronaut, booster, capsule, clock, craft, earth, frame, gantry, mix, onPage, orbit, parachute, plume, puff, reentry, rocket, shade, ship, smoke, stars, station, tower, trail, upper } from "./parts.mjs";

const R = 3000, R1 = 3700, R2 = 4500, MU = R1 ** 3, SUN = [-0.9, -0.06, 0.42], deg = 180 / Math.PI;
const LEFT = 38, BURN = 80, MEET = 260, GO = 266, AIR = 324; // clock angles: into the low circle, the push, the station, the way home, the air
const OFF = 0.36, LANDED = 1.7; // when the first stage lets go, and when it stands on its legs

// ---- The path. d counts the parts of the trip: 0-1 climbing, 1-2 the low circle, 2-3 the wide ellipse, 3-4 with the station, 4-5 falling, 5-6 under parachutes
const climb = (u) => clock(LEFT * u ** 3, R + (R1 - R) * Math.sin((u * Math.PI) / 2));
const WIDE = orbit({ near: R1, far: R2, top: BURN, mu: MU }), HIGH = orbit({ near: R2, mu: MU }), HALF = WIDE.period / 2, WAIT = (BURN - LEFT) / deg, PACE = 360 / HIGH.period;
const COAST = (() => { const low = R + 480, e = (R2 - low) / (R2 - low * Math.cos((AIR - GO) / deg)); return orbit({ near: (R2 * (1 - e)) / (1 + e), far: R2, top: GO - 180, mu: MU }); })(), FALL = COAST.path(COAST.period / 2, COAST.time(AIR), 90);
// From the top of the air it is gravity and drag, one small step at a time: thin air first, then the parachutes.
const DROP = (() => { let { p, v } = COAST.at(COAST.time(AIR)); const pts = [p], dt = 0.0004; for (let i = 0; i < 9000; i++) { const r = Math.hypot(...p), h = r - R, k = (0.008 * Math.exp(-h / 140) + 0.2 * smooth(part(h, 380, 300))) * Math.hypot(...v); v = v.map((x, j) => x - ((MU * p[j]) / r ** 3 + k * x) * dt); p = add(p, v, dt); if (Math.hypot(...p) < R) break; if (dist(p, pts.at(-1)) > 6) pts.push(p); } return pts; })(), SPLASH = 360 + Math.atan2(DROP.at(-1)[0], -DROP.at(-1)[1]) * deg;
const TRACK = [range(81, (i) => climb(i / 80)), range(61, (i) => clock(lerp(LEFT, BURN, i / 60), R1)), WIDE.path(0, HALF, 90), range(9, (i) => clock(lerp(MEET, GO, i / 8), R2)), FALL, DROP];
const HOMEWARD = through([[LEFT * OFF ** 3, (R1 - R) * Math.sin((OFF * Math.PI) / 2)], [2.7, 470], [2.6, 545], [0.9, 570], [-1.8, 520], [-3.7, 400], [-4.7, 210], [-4.9, 26]], 12); // the first stage: [clock angle, height]
const time = (d) => (d < 2 ? (d - 2) * WAIT : Math.min(1, d - 2) * HALF + Math.max(0, d - 3) * ((GO - MEET) / PACE)); // seconds since the push. The low circle turns one radian a second
const pulse = (v, a, b, c, d) => phase(v, a, b) * (1 - phase(v, c, d));
const walk = (pts, u) => { const n = pts.length - 1, i = clamp(u) * n, k = Math.min(n - 1, Math.floor(i)), head = (j) => unit(sub(pts[Math.min(n, j + 1)], pts[Math.max(0, j - 1)])), v = P(head(k), head(k + 1), i - k); return { p: P(pts[k], pts[k + 1], i - k), rot: Math.atan2(v[0], -v[1]) * deg }; };
/** Where the ship is on the path, and which way it is moving. */
const where = (d) => { const k = clamp(Math.floor(d), 0, 5), f = clamp(d - k); if (k === 0) return walk(TRACK[0], f); if (k === 2) { const q = WIDE.at(f * HALF); return { p: q.p, rot: q.rot }; } if (k === 1 || k === 3) { const c = k === 1 ? lerp(LEFT, BURN, f) : lerp(MEET, GO, f); return { p: clock(c, k === 1 ? R1 : R2), rot: c + 90 }; } return walk(TRACK[k], f); };
const flown = (d) => { const k = clamp(Math.floor(d), 0, 5), f = clamp(d - k), t = TRACK[k]; return [...TRACK.slice(0, k).flat(), ...t.slice(0, Math.floor(f * (t.length - 1)) + 1), where(d).p]; };
const BRAKE = where(4.34).p;
/** The first stage on its way back to the pad: where it is, how it leans. */
const home = (d, size) => { const u = part(d, OFF, LANDED), [a, h] = walk2(HOMEWARD, u ** 1.5); return { at: clock(a * lerp(1, size ** 0.98, u), R + lerp(h, h * size, u)), rot: lerp(walk(TRACK[0], OFF).rot, a * size, smooth(u * 2.4)), scale: size, yaw: 14, pitch: lerp(-16, 6, u) }; };

export default {
  flow: true, live: true, still: 2, cover: 0, thumb: 1,
  ask: "Space starts 100 kilometers up. To stay that close to the Earth you have to go sideways, at almost 8 kilometers a second.",
  opening: { d: 0.1, size: 1, smoke: 1, line: 0, rings: 0, marks: 0, back: 0, crew: 0 },
  frame: [-745, -3690, 1240, 775], tall: [-230, -3690, 460, 720],
  title: { set: {}, frame: [-745, -3690, 1240, 775], tall: [-230, -3680, 460, 717], room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], at: "tl" },
  stops: [
    { stop: "Leaving", say: "A rocket throws gas down very fast, and the gas pushes the rocket up. It needs nothing else to push on.", go: 0, set: { d: 0.31 }, frame: [-225, -3520, 480, 330], tall: [-110, -3490, 300, 350], at: "l" },
    { say: "Most of its weight is fuel, and the oxygen to burn it. When the big tank runs dry the rocket lets it go, and what is left speeds up.", set: { d: 0.47, smoke: 0.6, line: 1 }, frame: [-60, -3840, 950, 594], tall: [40, -3860, 660, 780], at: "br" },
    { say: "It has been leaning over since the first seconds. Height alone would not keep it up there. Going sideways at almost 8 kilometers (5 miles) a second does.", set: { d: 0.93, smoke: 0, line: 1, size: 1.5 }, frame: [-560, -4330, 2900, 1810], tall: [500, -4250, 1700, 2100], at: "bl" },
    { stop: "Getting around", say: "One push sends the ship climbing, and a second keeps it on a wider circle, where everything moves slower. The pale ship stayed low, and it is pulling ahead.", go: 1, set: { d: 2.88, smoke: 0, line: 1, size: 2.8, rings: 1, marks: 1 }, frame: [-4900, -4850, 9700, 9600], tall: [-4780, -5400, 8500, 9000], at: "r" },
    { stop: "Living there", say: "The station, the ship and the crew all fall around the Earth together. That is why they float.", go: 2, set: { d: 3.3, smoke: 0, line: 1, size: 2.8 }, frame: [-5080, -520, 2200, 1400], tall: [-5150, -600, 1500, 1500], at: "l" },
    { say: "Out here there is no floor to stand on and almost no air. Push off with a fingertip and you drift, and you hardly slow down until you grab hold.", set: { d: 3.5, smoke: 0, line: 1, size: 2.8, crew: 1 }, frame: [-4584, 262, 186, 116], tall: [-4575, 245, 135, 165], at: "bl" },
    { stop: "Coming home", say: "To come down, the ship turns tail first and uses its engine as a brake. It slows a little, enough to fall into the air below.", go: 3, set: { d: 4.34, smoke: 0, line: 1, size: 2.8 }, frame: [BRAKE[0] - 420, BRAKE[1] - 560, 1800, 1120], tall: [BRAKE[0] - 400, BRAKE[1] - 560, 1350, 1300], at: "l" },
    { say: "Nearly all that speed turns into heat. Air piles up in front of the ship, cannot get out of the way in time, and glows.", set: { d: 5.02, smoke: 0, line: 1, size: 2.6 }, frame: [-2705, -3318, 1100, 700], tall: [-2500, -3270, 800, 900], at: "r" },
    { say: "The air has done most of the braking. Parachutes do the rest, and the ship meets the sea at about the speed of a fast bicycle.", set: { d: 5.72, smoke: 0, line: 1, size: 2 }, frame: [-2050, -3800, 1900, 1190], tall: [-2110, -3750, 1000, 1250], at: "l" },
    { say: "Up, around and home. The first stage landed eight minutes after it left, and has been waiting since. The ships are drawn far too big.", set: { d: 5.96, smoke: 0, line: 1, size: 2.8, rings: 0.6, back: 1 }, frame: [-4900, -4850, 9700, 9600], tall: [-4300, -6100, 8300, 9000], at: "l" },
  ],
  draw(g, s, env) {
    const { look, view, t } = env, { d, size } = s, px = g.px, near = (p, r) => p[0] + r > view[0] && p[0] - r < view[2] && p[1] + r > view[1] && p[1] - r < view[3];
    const ground = (x) => -Math.sqrt(Math.max(0, R * R - x * x)), H = where(d), pad = near([0, -R - 320 * size], 420 * size);
    stars(g, look, { t, n: 210, shift: [view[0] / 60000, view[1] / 60000] });
    earth(g, look, { r: R, sun: [SUN[0], SUN[1], SUN[2] + 0.75 * pulse(d, 0.5, 0.88, 1.05, 2.2)] }); // it climbs out of the night into the day
    if (s.rings > 0) g.circle([0, 0], R1, { stroke: look.hull, width: 1, alpha: 0.3 * s.rings }).circle([0, 0], R2, { stroke: look.hull, width: 1, alpha: 0.3 * s.rings });

    // ---- the pad, its smoke, and the first stage's way back
    const off = d < OFF ? 1 : 1 - smooth(part(d, OFF, 1)), O = { at: add(H.p, polar(-STACK.ship * size * (1 - off), (H.rot - 90) / deg)), rot: H.rot, scale: size, yaw: 14, pitch: -16 }, mouth = onPage(O, [0, 0, 0]);
    const S = { at: [0, -R + 14], w: 560, h: 250, light: [mouth[0], Math.max(mouth[1], -3130) + 50], reach: 350, n: 108, t, ground: (x) => ground(x) + 14, alpha: s.smoke }, smoky = s.smoke > 0.01 && near([0, -3150], 800);
    if (pad) craft(g, { at: [-92 * size, ground(92 * size) + 4], yaw: 24, pitch: 0, scale: size }, (w) => gantry(w, look, { arms: 0, lamps: 0.4 + 0.6 * s.smoke }));
    if (smoky) { smoke(g, look, { ...S, part: "back" });
      for (let i = 0; i < 30; i++) { const u = (i / 30) * OFF, q = climb(u), age = d - u; if (age < 0.12 || u < 0.09) continue; const r = (30 + 80 * clamp(age * 1.6)) * (0.8 + 0.4 * hash(i, 3)); g.with({ alpha: s.smoke * clamp((age - 0.12) * 9) }, () => puff(g, look, add(q, [spread(i, 5) * r * 0.5, 0]), r, mouth, 240, mix(look.steel, look.char, 0.55), 1, i)); } }
    if (s.back > 0) g.line(HOMEWARD.map(([a, h]) => clock(a * size ** 0.98, R + h * size ** 0.6)), { stroke: look.hull, width: 1.3, alpha: 0.7 * s.back, dash: [2, 5] });
    if (d > 4.1 && d < 5) g.line([...FALL, ...DROP], { stroke: look.flame, width: 1.6, alpha: 0.55 * pulse(d, 4.1, 4.3, 4.8, 5), dash: [3, 7] });
    if (s.line > 0) trail(g, look, flown(d < OFF || d > 0.6 ? d : lerp(OFF, d, smooth(part(d, 0.48, 0.6)))), { width: 2.8, alpha: s.line, tail: 0.6 });

    // ---- marks at equal times, and the pale ship that stayed on the low circle
    const low = (q) => BURN + q * deg, now = time(d);
    if (s.marks > 0) { for (let k = 1; k * 0.17 < now; k++) { g.circle(WIDE.at(k * 0.17).p, 4.4 * px, { fill: look.fire, stroke: look.edge, width: 1, alpha: s.marks }).circle(clock(low(k * 0.17), R1), 3.6 * px, { fill: look.hull, stroke: look.edge, width: 1, alpha: s.marks }); }
      craft(g, { at: clock(low(now), R1), rot: low(now) + 90, scale: size, yaw: 20 }, (w) => ship(w, { ...look, flame: look.hull }, {})); }

    // ---- the first stage, once it has let go. Until the upper bell is clear of it, it is painted in front
    let gap = 999; const first = () => { const u = part(d, OFF, LANDED), B = home(d, size), { at, rot } = B, burn = phase(u, 0.72, 0.78) * (1 - phase(u, 0.985, 1));
      if (burn > 0) plume(g, look, { at, rot, r: 14 * size, len: 200 * size, power: burn, t });
      craft(g, B, (w) => booster(w, look, { fins: phase(u, 0.05, 0.25), legs: phase(u, 0.8, 0.95), soot: 0.9 * phase(u, 0, 0.3), burn })); }, flying = d >= OFF && near(home(d, size).at, 420 * size);
    if (flying) { const u = part(d, OFF, LANDED); gap = u > 0.2 ? 999 : dist(onPage(home(d, size), [0, 0, STACK.upper]), onPage(O, [0, 0, STACK.upper])) / size; if (gap > 50) first(); }

    // ---- the climb
    const out = 1 - phase(d, OFF - 0.035, OFF); // the big engines run dry just before the tank lets go
    if (d < OFF) { g.with({ clip: [[mouth[0] - 900, mouth[1] - 900], [mouth[0] + 900, mouth[1] - 900], [mouth[0] + 900, -R + 10], [mouth[0] - 900, -R + 10]] }, () => plume(g, look, { at: mouth, rot: H.rot, r: 31 * size, len: lerp(240, 380, part(d, 0.1, 0.3)) * size, power: out, t })); craft(g, O, (w) => rocket(w, look, { burn: out })); }
    else if (d < 1.4) { const on = phase(gap, 50, 95) * (1 - phase(d, 0.985, 1.01)), go = part(d, 1.04, 1.4), tip = part(d, 0.5, 0.64);
      plume(g, look, { at: onPage(O, [0, 0, STACK.upper]), rot: H.rot, r: 14 * size, len: 330 * size, vac: 0.85, power: on, t });
      if (go > 0) g.with({ alpha: 1 - go }, () => craft(g, { ...O, at: onPage(O, [0, 0, -260 * go]) }, (w) => upper(w, look, { at: [0, 0, STACK.upper], burn: on })));
      craft(g, O, (w) => { if (go === 0) upper(w, look, { at: [0, 0, STACK.upper], burn: on }); ship(w, look, { at: [0, 0, STACK.ship], wings: phase(d, 1.1, 1.4), bell: go > 0 }); });
      if (tip < 1) g.with({ alpha: 1 - tip }, () => craft(g, O, (w) => tower(w, look, { at: [120 * tip, 0, STACK.tower + 500 * tip ** 2] }))); if (flying && gap <= 50) first(); }
    if (smoky) smoke(g, look, { ...S, part: "front" });

    // ---- the station, with the ship docked nose first
    const met = part(d, 2.93, 3), arc = ((230 * size) / R2) * deg, c = d < 3 ? MEET - PACE * (HALF - now) : d < 4 ? lerp(MEET, GO, d - 3) : GO + Math.min(1, d - 4) * 120 + Math.max(0, d - 5) * 130, SO = { at: clock(c + arc, R2), rot: c + arc - 180, scale: size, yaw: 26, pitch: 20 }, dock = met > 0 && d < 4;
    if (near(SO.at, 420 * size) || (d > 2.9 && d < 4.1)) craft(g, SO, (w) => { station(w, look, { turn: 14 }); if (dock) ship(frame(w, { ...DOCKED, at: [230 + 500 * (1 - met), 0, 0] }), look, { turn: 34 }); });
    if (s.crew > 0) { const k = size / 2.8, hull = onPage(SO, [168, 0, 0]), o = lerp(0.3, 1, phase(s.crew, 0.42, 1)), q = (x, y) => add(hull, [(-57 + (x + 57) * o) * k, (34 + (y - 34) * o) * k]), at = q(-101 + 1.6 * Math.sin(t * 0.35), -2 + 1.2 * Math.cos(t * 0.5));
      g.with({ alpha: phase(s.crew, 0.42, 0.62) }, () => { g.cord(through([add(at, [3 * k, 1 * k]), q(-89, 9), q(-79, 25), q(-88, 38), q(-98, 30), q(-88, 21), q(-72, 27), q(-57, 34)], 12), 1.3 * k, look.flame).circle(q(-57, 34), 2.2 * k, { fill: look.steel, stroke: look.edge, width: 1 }).circle(q(-57, 34), 1 * k, { fill: look.char }); craft(g, { at, rot: -12 + 4 * Math.sin(t * 0.3), scale: size * 0.18, yaw: 26, pitch: 8 }, (w) => astronaut(w, look, { pose: "reach" })); }); }

    // ---- the ship on its own, out and back
    if (d >= 1.4 && !dock && d < 4.72) { const back = smooth(part(d, 4.06, 4.24)), free = phase(d, 4, 4.12), port = { ...SO, at: clock(GO + arc, R2), rot: GO + arc - 180 }, base = onPage(port, [230, 0, 0]), nose = sub(onPage(port, [148, 0, 0]), base), left = d >= 4 && free < 1, off0 = left ? mod(H.rot - Math.atan2(nose[0], -nose[1]) * deg + 180, 360) - 180 : 0, rot = H.rot - off0 * (1 - free) + 180 * back, second = pulse(d, 2.8, 2.86, 2.9, 2.928), burn = pulse(d, 1.97, 2, 2.05, 2.1) + second + pulse(d, 4.26, 4.3, 4.42, 4.46), E = { at: left ? P(base, H.p, free) : H.p, rot, scale: size, yaw: 20 }; // it leaves the port exactly as it was docked
      if (burn > 0) plume(g, look, { at: H.p, rot, r: 8 * size, len: lerp(150, 230, second) * size, vac: 0.9, power: burn, t });
      craft(g, E, (w) => ship(w, look, { burn }));
      const still = 1 - phase(d, 4, 4.06);
      if (left && still > 0) g.with({ alpha: still }, () => craft(g, { ...port, at: add(port.at, sub(E.at, base)) }, (w) => ship(frame(w, DOCKED), look, { turn: 34 }))); }
    if (d >= 4.72) { const hot = pulse(d, 4.76, 4.94, 5.06, 5.24), open = phase(d, 5.26, 5.5), hang = smooth(part(d, 5.2, 5.5)), nose = lerp(H.rot + 180, 360 + (SPLASH - 360) * 0.35, hang), E = { at: H.p, rot: nose, scale: size, yaw: 20, pitch: lerp(-10, 8, hang) }, gap = part(d, 4.72, 4.9);
      if (gap < 1) g.with({ alpha: 1 - gap }, () => craft(g, { ...E, at: onPage(E, [70 * gap, 0, 260 * gap]) , rot: nose + 40 * gap }, (w) => ship(w, look, { burnt: 0 })));
      reentry(g, look, { at: H.p, rot: nose, r: 29 * size, heat: hot, t, part: "back" });
      craft(g, E, (w) => { capsule(w, look, { burnt: 0.75 * phase(d, 4.8, 5.05) }); if (open > 0) parachute(w, look, { at: [0, 0, 42], open, r: 120, long: 170, t }); });
      reentry(g, look, { at: H.p, rot: nose, r: 29 * size, heat: hot, t, part: "front" }); }
  },
};
const walk2 = (pts, u) => { const i = clamp(u) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(i)); return P(pts[k], pts[k + 1], i - k); };
