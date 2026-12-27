// Three mirrors that meet like the corner of a room. Each one turns the light around in one direction only: sideways, front to back, up
// and down. After all three it runs back along the line it came by. The bounces are worked out in three dimensions, then projected.
import { TAU, add, angle, clamp, deg, dist, hash, lerp, mod, polar, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, space, turned, unit3 } from "../../engine/solid.mjs";
import { lamp, lampAt, light, ray } from "./parts.mjs";

const S = 220, T = 13, CELL = 25, GROW = (S * Math.sqrt(2 / 3)) / CELL, VIEW = { yaw: 38, pitch: 30 };
/** The three mirrors: right wall, left wall, floor. */
const FACES = [[[0, 0, 0], [0, -S, 0], [0, -S, S], [0, 0, S]], [[0, 0, 0], [-S, 0, 0], [-S, 0, S], [0, 0, S]], [[0, 0, 0], [-S, 0, 0], [-S, -S, 0], [0, -S, 0]]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const EYE = [-Math.sin(rad(VIEW.yaw)) * Math.cos(rad(VIEW.pitch)), -Math.cos(rad(VIEW.yaw)) * Math.cos(rad(VIEW.pitch)), Math.sin(rad(VIEW.pitch))];
/** The way light travels when its lamp stands at az degrees around the corner and el degrees up. */
const heading = (az, el) => [Math.cos(rad(el)) * Math.cos(rad(az)), Math.cos(rad(el)) * Math.sin(rad(az)), -Math.sin(rad(el))];
/** How far each mirror has slid out of the corner: the right wall runs off along its own line, the floor comes toward the reader. a, b, c: 1 is in place. */
const slid = (s) => [[0, -1100 * (1 - s.a), 0], [0, 0, 0], [-900 * (1 - s.c), -900 * (1 - s.c), 0]];
/** One ray that passes the corner at a distance r (a vector), heading along d. gone: how far each mirror has slid, [right wall, left
 *  wall, floor]. A mirror covers 0 to S from its own corner, and light that misses it goes straight on. Returns the points it goes through, from L before the corner to L2 after it. */
function bounce(r, d, gone, L, L2 = L) {
  const side = [-1, -1, 1], at = r.map((v) => v), v = [...d], pts = [add3(r, d, -L)], on = [], flips = []; let now = -L;
  const hits = [0, 1, 2].filter((i) => d[i] * side[i] < 0).map((i) => ({ i, t: -r[i] / d[i] })).sort((a, b) => a.t - b.t);
  let p = pts[0];
  for (const h of hits) { const q = add3(p, v, h.t - now); if ([0, 1, 2].some((k) => k !== h.i && ((q[k] - gone[h.i][k]) * side[k] < -0.5 || (q[k] - gone[h.i][k]) * side[k] > S))) continue; q[h.i] = 0; pts.push(q); on.push(h.i); v[h.i] *= -1; flips.push([...v]); p = q; now = h.t; }
  pts.push(add3(p, v, L2 - now)); return Object.assign(pts, { on, flips, dir: v });
}

/** The last screen: where the lamp stands, and how far the corner can tip before the reader would see the left wall from behind. */
const AIM = { az: 34, el: 40 }, held = (s) => ({ turn: s.turn, tip: s.turn === 0 && s.tip === 0 ? 0 : Math.min(s.tip, deg(Math.atan((EYE[0] * Math.sin(rad(s.turn)) - EYE[1] * Math.cos(rad(s.turn))) / EYE[2])) - 4) });
const SHEET = { corner: 0, more: 1, off: 17, thick: 9, comb: 1, small: 1, yaw: 45, pitch: 35.26, sx: -140, sy: 120 };
/** A large line in rows that hold together, so a phone gives it the full width. */
const rows = (...r) => r.map((s) => s.replaceAll(" ", "\u00a0")).join("\n");

export default {
  ask: "Why does a bike reflector shine back at the car behind it?",
  live: true, still: 0.7,
  opening: { corner: 1, a: 1, b: 1, c: 1, yaw: VIEW.yaw, pitch: VIEW.pitch, az: 22, el: 49, off: 29, thick: 16, slide: 0, lift: 0, roll: 0, far: 640, more: 0, turn: 0, tip: 0, parts: 0, small: 0, comb: 0, moon: 0, sx: 0, sy: 0 },
  frame: [-440, -425, 700, 660], tall: [-330, -440, 520, 660],
  title: { set: SHEET, frame: [-280, -10, 300, 280], room: [0.442, -0.006, 1.065, 0.925], tall: [-262, -60, 200, 300], tallRoom: [0, 0.02, 1, 0.72] },
  beats: [
    { say: "Three flat faces meet in every small cell of a bike reflector, like the corner of a room. The cell is clear plastic, and its faces act as mirrors. They send light straight back to its lamp.", at: "r", set: {} },
    { say: "One flat mirror can't do that. Shine at it from the side and the light goes off somewhere else.", at: "br", set: { a: 0, c: 0, az: 34, el: 12, off: 0, thick: 20, slide: -112, lift: 112, roll: 50, far: 560 }, frame: [-420, -262, 800, 400], tall: [-275, -330, 430, 560] },
    { say: "Look down on two mirrors in a corner. One turns the light around sideways and the other front to back, so it heads home.", at: "r", set: { c: 0, yaw: 0, pitch: 90, az: 40, el: 0, off: 60, thick: 17, lift: 90, far: 440, parts: 1 }, frame: [-340, -50, 410, 400], tall: [-330, -100, 370, 500] },
    { say: "Shine from higher up and two mirrors are not enough. The light comes back, but it is still going down.", at: "l", set: { c: 0, az: 60, el: 40, lift: 120, roll: -42, thick: 13, far: 980 }, frame: [-300, -560, 660, 730], tall: [-270, -620, 560, 900] },
    { say: rows("Add a mirrored floor,", "and light goes back the", "way it came."), size: "l", at: "l", set: { az: 60, el: 40, roll: -42, off: 36, thick: 13, far: 980 }, frame: [-300, -475, 620, 690], tall: [-270, -560, 540, 840] },
    { say: "The floor turns down into up, so now all three directions are turned around. Any beam that reaches all three mirrors goes back to its own lamp.", at: "bl", set: { off: 17, thick: 9, more: 1 }, frame: [-560, -560, 1120, 780], tall: [-415, -560, 830, 960] },
    { say: "A bike reflector is a whole sheet of these corners, side by side. It throws a car's light back at the car, so the driver sees it blaze.", at: "l", set: { corner: 0, more: 1, off: 17, thick: 9, comb: 1, small: 1, yaw: 45, pitch: 35.26 }, frame: [-300, -345, 660, 670], tall: [-190, -330, 380, 580] },
    { say: "Astronauts left a hundred corners on the Moon in 1969. Each one still turns light from Earth around all three ways, so it comes home, 2.5 seconds after it left.", at: "tl", room: [0, 0.02, 1, 0.945], tallRoom: [0, 0.17, 1, 1], set: { corner: 0, moon: 1, small: 1, yaw: 45, pitch: 35.26, off: -32, thick: 11 }, frame: [-370, -300, 760, 440], tall: [-190, -400, 390, 640] },
  ],
  play: { say: "Turn the corner and tip it. The light keeps coming back to the lamp. Find where it stops.", at: "r", set: { corner: 1, moon: 0, small: 0, yaw: VIEW.yaw, pitch: VIEW.pitch, az: AIM.az, el: AIM.el, off: -32, thick: 11, far: 800, turn: -14, tip: -10 }, frame: [-480, -460, 730, 700], tall: [-380, -470, 590, 740] },
  handles: [{ keys: ["turn", "tip"], ranges: [[-34, 46], [-22, 33]], key: "turn", label: ["Turn the corner around", "Tip the corner"], from: 9, value: (s) => { const h = held(s), n = goingHome(s), way = (v, a, b) => `${Math.round(Math.abs(v))} degrees${Math.abs(v) < 0.5 ? "" : v < 0 ? a : b}`; return `Turned ${way(h.turn, " to the left", " to the right")} and tipped ${way(h.tip, " away from you", " toward you")}: ${n === 9 ? "all the light goes" : n ? `${Math.round((n / 9) * 100)} percent of the light goes` : "no light goes"} back to the lamp`; }, at: (s) => space({ look: {} }, VIEW).p(turned([0, -S, S], [["x", held(s).tip], ["z", s.turn]])), drag: (p, s) => reach(p, s) }],
  draw(g, s, env) {
    // The big corner shrinks until it is one cell of the sheet. The sheet shrinks into the tray on the Moon, and one corner grows back out of it.
    const m = smooth(s.moon), cell = trayCell(env.tall), out = [cell[0] * m, (cell[1] + sunk(m, env.tall)) * m], small = settle(s.small), z = GROW ** (1 - small) * TINY ** (m ** 1.4);
    if (s.moon > 0) moon(g, s, env);
    if (s.comb > 0) g.with({ at: out, alpha: smooth(s.comb * 8), scale: z }, () => comb(g, s, env, env.view.map((v, i) => (v - out[i % 2]) / z)));
    if (s.corner > 0) g.with({ at: out, alpha: smooth(s.corner * (s.moon > 0 ? 6 : 2)), scale: GROW ** -(s.moon > 0 ? s.small ** 1.6 : small) * 0.3 ** m }, () => corner(g, s, env));
  },
  notes: {
    answer: "It is molded into tiny corners of clear plastic, each with three faces at right angles that act as mirrors. Every face turns light around in one direction: sideways, front to back, or up and down. Light that meets all three runs the opposite way, back to its lamp, even when that lamp stands off to one side. Anything that does this is called a retroreflector.",
    meet: [
      ["Road signs", "The bright sheets on road signs are full of tiny corners or glass beads. They send headlight back to the car, so the sign seems lit."],
      ["Small boats", "Many carry a metal corner on the mast. It sends a ship's radar straight back, so a small boat is easier to see on the screen. It can still be missed, so the crew has to keep a lookout."],
      ["Surveyors", "A corner of glass on a pole sends a laser back to the instrument that fired it. The time it takes gives the distance."],
      ["Cat's eyes at night", "They shine back too, but in another way. The eye focuses light onto a shiny layer at the back, which returns it the way it came."],
    ],
    number: ["3.8 cm", "How much farther away the Moon gets every year. We know from timing light that bounces off the corners left there."],
    wrong: ["Reflectors glow by themselves.", "They make no light at all. Walk away from the car and look from the side of the road, and the same reflector is dark."],
    about: { name: "Retroreflector", wiki: "https://en.wikipedia.org/wiki/Retroreflector" }, see: ["optics/reflection", "animals/night-eyes", "optics/total-internal-reflection"],
  },
};
/** How many of the lamp's nine rays meet all three mirrors on the last screen, and so go home. */
function goingHome(s0) {
  const s = { ...s0, ...held(s0) }, back = [["z", -s.turn], ["x", -s.tip]], d = heading(s.az, s.el), e0 = unit3(cross(d, EYE)), e1 = add3(e0.map((v) => v * Math.cos(rad(s.roll))), cross(d, e0), Math.sin(rad(s.roll))), local = turned(d, back);
  return range(9, (i) => { const r = turned(add3([s.slide, 0, s.lift], e1, s.off + lerp(-s.thick, s.thick, i / 8)), back), n = (T - r[1]) / local[1], q = add3(r, local, n), shut = local[1] < 0 && n > -s.far && q[0] > -S && q[0] < T && q[2] > -T && q[2] < S; return !shut && bounce(r, local, slid(s), s.far + 24).on.length === 3; }).filter(Boolean).length;
}
/** Finds the turn and tip that bring the top of the right wall under the pointer. */
function reach(p, s) {
  const w = space({ look: {} }, VIEW), at = (u, v) => w.p(turned([0, -S, S], [["x", v], ["z", u]])); let u = s.turn, v = s.tip;
  for (let i = 0; i < 8; i++) { const q = at(u, v), a = sub(at(u + 0.5, v), q), b = sub(at(u, v + 0.5), q), e = sub(p, q), D = (a[0] * b[1] - a[1] * b[0]) * 2 || 1e-6; u = clamp(u + (e[0] * b[1] - e[1] * b[0]) / D, -60, 60); v = clamp(v + (a[0] * e[1] - a[1] * e[0]) / D, -60, 60); }
  return { turn: u, tip: held({ turn: clamp(u, -34, 46), tip: v }).tip };
}

function corner(g, s0, { look, tall }) {
  const s = { ...s0, ...held(s0) }, gone = slid(s), w = space(g, { yaw: s.yaw, pitch: s.pitch }), spinBy = [["x", s.tip], ["z", s.turn]], back = [["z", -s.turn], ["x", -s.tip]], P3 = (q) => w.p(turned(q, spinBy)), have = [s.a, s.b, s.c];
  /** Nine rays side by side from a lamp. One that meets the brass back of the left wall ends there. */
  const fan = (az, el, far) => {
    const d = heading(az, el), e0 = unit3(cross(d, EYE)), e1 = add3(e0.map((v) => v * Math.cos(rad(s.roll))), cross(d, e0), Math.sin(rad(s.roll))), local = turned(d, back), aim = [s.slide, 0, s.lift];
    const runs = range(9, (i) => { const r = turned(add3(aim, e1, s.off + lerp(-s.thick, s.thick, i / 8)), back), n = (T - r[1]) / local[1], q = add3(r, local, n), shut = local[1] < 0 && s.a === 1 && n > -far && q[0] > -S && q[0] < T && q[2] > -T && q[2] < S;
      const p = shut ? Object.assign([add3(r, local, -far), q], { on: [], flips: [], dir: local }) : bounce(r, local, gone, far + 24); return Object.assign(p.map(P3), { on: p.on, face: p.on, index: p.on, end: shut ? "stop" : "far", full: p, shut }); });
    return { d, aim, runs };
  };
  const shut = s.turn || s.tip ? fan(s.az, s.el, s.far).runs.filter((r) => r.shut) : [];
  // light that a back turns away goes behind the corner. Then the brass backs, then the silvered faces
  const slab3 = (x, y, z, i) => have[i] > 0 && w.extrude({ shape: [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]], h: z[1] - z[0], at: turned(add3([0, 0, z[0]], gone[i]), spinBy), turn: spinBy, color: look.brass });
  g.shadow(P3([-S * 0.4, -S * 0.4, -T - 6]), 250, lerp(110, 200, s.pitch / 90), 0.6 * s.c);
  if (shut.length > 1) { light(g, look, shut, { strength: 0.85, lines: 0.35 }); g.glow(shut[shut.length >> 1][1], 60, look.light, 0.9); }
  slab3([-S, 0], [-S, 0], [-T, 0], 2); slab3([0, T], [-S, 0], [-T * s.c, S], 0); slab3([-S, T * s.a], [0, T], [-T * s.c, S], 1); w.done();
  const panes = FACES.map((f, i) => f.map((v) => add3(v, gone[i])));
  const face = (i, tone, streaks) => { if (have[i] <= 0) return; const q = panes[i].map(P3); g.with({}, () => {
    g.poly(q, { fill: g.linear(q[0], q[2], [[0, mix(look.ground, look.silver, tone * 0.55)], [0.45, mix(look.ground, look.silver, tone)], [1, mix(look.ground, look.silver, tone * 1.5)]]) });
    g.with({ clip: q }, () => { for (const [a, b] of streaks) { const m = (u, v) => [lerp(lerp(q[0][0], q[1][0], u), lerp(q[3][0], q[2][0], u), v), lerp(lerp(q[0][1], q[1][1], u), lerp(q[3][1], q[2][1], u), v)]; g.poly([m(a, 0), m(b, 0), m(b - 0.42, 1), m(a - 0.42, 1)], { fill: alpha(look.ink, 0.07) }); } });
    g.line([...q, q[0]], { stroke: mix(look.silver, look.ink, 0.4), width: lerp(1.5, 3.5, smooth((s.pitch - 70) / 20)) });
  }); };
  face(2, 0.3, [[0.7, 0.86], [0.9, 0.94]]);
  face(1, 0.24, [[0.62, 0.84], [0.89, 0.93]]);
  face(0, 0.4, [[0.86, 1.04], [1.09, 1.13]]);
  // light: the lamps, and a flat ribbon of rays from each
  // each lamp comes in from off the page along its own beam, one after another, and lights up when it is in place
  const near = tall ? 0.8 : 1, here = (s.corner - 0.35) / 0.65, lamps = [[s.az, s.el, s.far, here], [46, 71, 560 * near, Math.min(here, s.more * 1.6)], [7, 20, 560 * near, Math.min(here, s.more * 1.6 - 0.3)], [80, 44, 1060 * near, Math.min(here, s.more * 1.6 - 0.6)]];
  lamps.forEach(([az, el, there, k0], no) => { if (k0 <= 0) return; const k = clamp(k0), far = there + 1700 * (1 - smooth(k / 0.8)) * GROW ** settle(s.small), lit = smooth((k - 0.76) / 0.24);
    const { d, aim, runs: all } = fan(az, el, far), runs = all.filter((r) => !r.shut), mid = runs[runs.length >> 1] ?? all[4], from = w.p(add3(aim, d, -far)), dir = angle(from, w.p(aim)), home = mid.on.length === 3 || (s.c < 0.5 && s.a > 0.5 && el < 1), L = lampAt({ at: from, dir, wide: 2 * (Math.abs(s.off) + s.thick) + 10 });
    lamp(g, look, L, { stand: 0, part: "back", on: lit });
    if (lit > 0 && runs.length > 1) g.with({ alpha: lit }, () => {
    if (!no) panes.forEach((f, i) => { if (have[i] <= 0) return; const ghost = runs.map((q) => Object.assign(q.full.map((v) => P3(v.map((c, j) => (j === i ? -c : c)))), { on: q.on, end: "far" })), thin = Math.min(...[1, -1].map((e) => { const [a, b] = ghost[0].slice(e > 0 ? 0 : -2), c = ghost.at(-1).at(e > 0 ? 0 : -1), u = unit(sub(b, a)), v = sub(c, a); return Math.abs(u[0] * v[1] - u[1] * v[0]); }));
      g.with({ clip: f.map(P3), alpha: have[i] * smooth((thin - 3) / 12) }, () => light(g, look, ghost, { strength: 0.2, lines: 0.12, soft: 4 })); });
    light(g, look, runs, { strength: 0.85, lines: 0.35, soft: home ? 4 : 260 });
    ray(g, look, mid, { width: 2.4, strength: 0.95 });
    for (const p of mid.slice(1, -1)) g.glow(p, 34, look.light, 0.8);
    });
    lamp(g, look, L, { stand: 0, part: "front", on: lit });
    if (s.parts > 0 && !no) steps(g, look, mid, s.parts);
  });
}
/** Splits the light's direction into sideways and front to back, on each leg of its path. The one that was turned around is red. */
function steps(g, look, path, k) {
  const q = path.full; if (q.flips.length < 2) return; const was = [[...q.flips[0]]]; was[0][q.on[0]] *= -1; const dirs = [was[0], ...q.flips];
  const at = [add(polar(170, angle(path[1], path[0]), path[1]), [44, 96]), add([(path[1][0] + path[2][0]) / 2, (path[1][1] + path[2][1]) / 2], [-36, 40]), add(polar(150, angle(path[2], path[3]), path[2]), [-44, -96])];
  dirs.forEach((d, i) => { const o = i === 1 ? add(at[1], [0, 0]) : at[i], L = i === 1 ? 52 : 74;
    for (const ax of [0, 1]) { const v = ax ? [0, -Math.sign(d[1]) * L] : [Math.sign(d[0]) * L, 0], red = q.on.slice(0, i).includes(ax); g.arrow(o, add(o, v), { stroke: red ? look.enamel : look.ink, width: 3.4, head: 14, alpha: k }); }
    g.circle(o, 3.4, { fill: look.ink, alpha: k }); });
}

/** A round reflector: a honeycomb of corners, each seen straight on, lit by a car's lamp that drifts past. */
function comb(g, s, { look, t }, [x0, y0, x1, y1]) {
  const R = CELL, H = 290, spot = [Math.sin(t * 0.5) * 70 - 30 + s.sx, Math.cos(t * 0.37) * 50 - 20 + s.sy], front = s.moon > 0 ? 9999 : s.comb ** 2.2 * 1000; // the light runs outward from the middle cell
  g.with({ alpha: smooth((front - 60) / 260) }, () => g.shadow([14, 22], H + 60, H + 60, 0.6).circle([0, 0], H + 26, { fill: g.linear([-H, -H], [H, H], [[0, shade(look.iron, 0.25)], [0.5, look.iron], [1, shade(look.iron, -0.5)]]), stroke: look.edge, width: 1.4 }).circle([0, 0], H + 5, { fill: shade(look.enamel, -0.7), stroke: look.edge, width: 1.4 }));
  g.with({ clip: range(90, (i) => polar(H, (i / 90) * TAU)) }, () => {
    const n = Math.ceil(H / (R * 1.5)) + 1;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const c = [i * R * Math.sqrt(3) + (j & 1 ? (R * Math.sqrt(3)) / 2 : 0), j * R * 1.5]; if (dist(c, [0, 0]) > H + R || c[0] < x0 - R || c[0] > x1 + R || c[1] < y0 - R || c[1] > y1 + R) continue;
      const shown = smooth((front - dist(c, [0, 0]) + 20) / 90); if (shown <= 0) continue; g.with({ alpha: shown }, () => {
      const lit = clamp(Math.exp(-((dist(c, spot) / 170) ** 2)) * (0.82 + 0.3 * hash(i * 31 + j, 5)) + 0.04), v = range(6, (k) => polar(R, (k * TAU) / 6 + TAU / 12, c));
      const tint = (m) => mix(shade(look.enamel, m - 0.28 * (1 - lit)), look.light, lit * lit * (0.62 + m * 0.5));
      // the three mirrors of one corner, set like the big one: a wall on each side of the upright edge, and the floor below
      g.poly([c, v[4], v[5], v[0]], { fill: tint(0.12) }).poly([c, v[2], v[3], v[4]], { fill: tint(-0.34) }).poly([c, v[0], v[1], v[2]], { fill: tint(-0.12) });
      g.line([[c, v[0]], [c, v[2]], [c, v[4]]], { stroke: shade(look.enamel, -0.55), width: 0.9, alpha: 0.7 }).line([...v, v[0]], { stroke: shade(look.enamel, -0.62), width: 1.3, alpha: 0.9 });
      if (lit > 0.5) g.glow(c, R * 1.1, look.light, (lit - 0.5) * 1.1);
      });
    }
  });
  g.with({ alpha: smooth((front - 60) / 260) }, () => g.glow(spot, 330, look.light, 0.3).circle([0, 0], H + 2, { stroke: shade(look.iron, 0.45), width: 1.6 }));
}

/** The ground comes up from below the page, and slows as it settles. */
const sunk = (m, tall) => (tall ? 1050 : 640) * (1 - m) ** 2;
// the tray leans to face the Earth, and the reflector shrinks into one of its hundred corners
// the sheet reaches its size a little before the camera does, so it is clear of the words when they come
const settle = (v) => 1 - (1 - clamp(v)) ** 2;
const LEAN = [["x", 42], ["z", 50]], BASE = [0, 0, 74], TINY = 7.4 / 316, trayCell = (tall) => space({ look: {} }, { yaw: 12, pitch: 22, at: [tall ? -30 : -170, 112] }).p(add3(turned([9, 9, 17.2], LEAN), BASE));
/** The tray of corners on the Moon, with the Earth it faces. A flash of light goes and comes back in the true time. */
function moon(g, s, { look, t, tall, view }) {
  const dust = mix(look.silver, look.ground, 0.45), here = smooth(s.moon), rise = sunk(here, tall), E = tall ? [96, -330 - 0.45 * rise] : [270, -235 - 0.55 * rise], [x0, , x1, y1] = view, ground = (x) => rise + 28 + 13 * Math.sin(x * 0.008 + 1) + 6 * Math.sin(x * 0.021);
  // no star stands where the words go
  for (let i = 0; i < 70; i++) { const p = [lerp(-900, 900, hash(i, 1)), lerp(-620, 10, hash(i, 2))]; if (p[0] > -370 && p[0] < 10 && p[1] > -262 && p[1] < -176) continue; g.circle(p, 0.7 + hash(i, 3), { fill: look.ink, alpha: here * (0.2 + 0.5 * hash(i, 4)) }); }
  // Earth, lit from the left
  g.glow(E, 74, look.glass, 0.35).circle(E, 31, { fill: g.radial(E, 34, [[0, mix(look.glass, look.ink, 0.55)], [0.6, look.glass], [1, shade(look.glass, -0.45)]], [E[0] - 12, E[1] - 10]) });
  g.with({ clip: range(40, (i) => polar(31, (i / 40) * TAU, E)) }, () => { for (const [x, y, a, b, r] of [[-12, -10, 16, 5, 0.5], [6, 4, 20, 5, 0.3], [-8, 14, 15, 4, -0.2]]) g.ellipse([E[0] + x, E[1] + y], a, b, { fill: look.ink, alpha: 0.55, rot: r }); g.circle([E[0] - 20, E[1] - 12], 47, { stroke: look.ground, thick: 32, alpha: 0.5 }); });
  // the ground
  const top = range(61, (i) => { const x = lerp(x0 - 20, x1 + 20, i / 60); return [x, ground(x)]; });
  g.poly([...top, [x1 + 20, y1 + 20], [x0 - 20, y1 + 20]], { fill: g.linear([0, 20 + rise], [0, 230 + rise], [[0, dust], [1, mix(dust, look.ground, 0.72)]]) }).line(top, { stroke: mix(look.silver, look.ink, 0.3), width: 1.4, alpha: 0.8 });
  for (let i = 0; i < 26; i++) { const x = lerp(-620, 620, hash(i, 7)), y0 = lerp(60, 210, hash(i, 8) ** 1.4), y = y0 + rise, r = (6 + 30 * hash(i, 9) ** 3) * lerp(0.5, 1.4, (y0 - 60) / 150); g.ellipse([x, y], r, r * 0.26, { fill: g.linear([x - r, y], [x + r, y], [[0, shade(dust, -0.55)], [1, shade(dust, 0.12)]]), alpha: 0.75 }); }
  // the tray, tilted to face the Earth
  const w = space(g, { yaw: 12, pitch: 22, at: [tall ? -30 : -170, 112 + rise] }), lean = LEAN, base = BASE, Q = (q) => add3(turned(q, lean), base), A = 90;
  g.shadow(w.p([10, 0, 0]), 150, 40, 0.75);
  w.box({ at: [0, 0, 0], size: [150, 170, 9], color: look.brass, turn: [["z", 50]] });
  for (const x of [-60, 60]) { const foot = turned([x, 60, 9], [["z", 50]]); w.tube({ points: [foot, Q([x, 64, 0])], r: 4, color: look.brass }).tube({ points: [turned([x, -60, 9], [["z", 50]]), Q([x, -64, 0])], r: 4, color: look.brass }); }
  w.extrude({ shape: [[-A, -A], [A, -A], [A, A], [-A, A]], h: 17, at: base, turn: lean, color: look.silver, layer: 2 });
  w.decal(Q([0, 0, 17.2]), turned([1, 0, 0], lean), turned([0, 1, 0], lean), () => {
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const c = [-A + 9 + i * 18, -A + 9 + j * 18], k = hash(i * 10 + j, 3); g.circle(c, 7.4, { fill: g.radial(c, 7.5, [[0, mix(look.glass, look.light, 0.55 + 0.35 * k)], [1, shade(look.glass, -0.35)]]), stroke: look.edge, width: 0.9 }).line([0, 1, 2].map((m) => [c, polar(7.1, m * (TAU / 3) + 0.5, c)]), { stroke: look.edge, width: 0.8, alpha: 0.75 }); }
  }, { layer: 3 }); w.done();
  // there and back: 1.28 seconds each way
  const mid = w.p(Q([0, 0, 16])), n = mod(t, 3.6), k = n / 1.28, q = k < 1 ? lerp(0, 1, k) : k < 2 ? 2 - k : -1, on = (v) => [lerp(E[0], mid[0], v), lerp(E[1], mid[1], v)];
  g.with({ alpha: smooth((here - 0.7) / 0.3) }, () => {
  g.line([on(0.12), mid], { stroke: look.light, width: 1.4, alpha: 0.5 }).glow(mid, 80, look.light, 0.3 + 0.7 * Math.exp(-(((n - 1.28) * 5) ** 2)));
  if (q >= 0) { const b = clamp(q + (k < 1 ? -0.12 : 0.12), 0.06, 1), a = clamp(q, 0.06, 1); if (Math.abs(a - b) > 0.01) g.line([on(b), on(a)], { stroke: g.linear(on(b), on(a), [[0, alpha(look.light, 0)], [1, look.light]]), width: 4, cap: "round" }); g.glow(on(a), 26, look.light, 1); }
  });
}
