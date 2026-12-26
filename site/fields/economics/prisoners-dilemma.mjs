// Two walled yards, two prisoners, four iron balls. A ball is a year in jail. Pointing throws your own year over the wall
// and tips one more down after it, so it always saves you 1 and always costs your partner 2. That is the whole game: 1 1, 0 3, 3 0, 2 2.
import { clamp, hash, lerp, part, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cam as eyeOf, cast, coin, hoop, lying, person } from "./parts.mjs";

// ---- The yards. The middle wall stands at x = 0, Red is on the left (side -1), Blue on the right (side 1)
const HALF = 11, IN = 124, OUT = 142, FRONT = -52, BACK = 68, WALL = 112, CAP = 6, B = 12.4, ROW = -22;
const SLOT = [74, 44, 104], stand = (side) => [side * 74, 28];
const years = (mine, theirs) => 1 - mine + 2 * theirs;
if ([[0, 0], [1, 0], [0, 1], [1, 1]].map(([m, t]) => years(m, t)).join() !== "1,0,3,2") throw new Error("The numbers in the words are not the numbers in the drawing");

/** A prisoner's own ball: on the ground, thrown over the wall, down on the other side. k: 0 silent, 1 has pointed. */
function own(side, k) {
  const u = part(k, 0.3, 0.84), hop = Math.sin(Math.PI * part(k, 0.84, 0.95)) * 7;
  return [lerp(side * SLOT[0], -side * SLOT[1], u ** 0.85), ROW + (side < 0 ? -9 : 14) * 4 * u * (1 - u), B + (side < 0 ? 200 : 216) * 4 * u * (1 - u) + hop];
}
/** The extra year that waits on the wall and rolls down after it. */
function extra(side, k) {
  const u = part(k, 0.52, 0.95) ** 1.35, x = u * SLOT[2], top = WALL + CAP + B, y0 = side < 0 ? -34 : 44;
  return [-side * x, lerp(y0, ROW, phase(u, 0.05, 0.6)), x < 13 ? top : B + (top - B) * (1 - ((x - 13) / (SLOT[2] - 13)) ** 2) + Math.sin(Math.PI * part(k, 0.95, 1)) * 4];
}
/** The hand that points: hanging at 0, aimed over the wall at 1. */
function hand(side, k) {
  const e = phase(k, 0, 0.36), [x, y] = stand(side), f = facing(side, k), F = [Math.cos(f), Math.sin(f)], S = [F[1], -F[0]], h = [x + S[0] * side * 15.4 + F[0] * 5, y + S[1] * side * 15.4 + F[1] * 5, 27], to = [x - side * 41, y - 13, 68];
  return h.map((v, i) => lerp(v, to[i], e) + (i === 0 ? -side * 5 * Math.sin(Math.PI * e) : 0));
}
const facing = (side, k) => ((-90 - side * 42 * phase(k, 0, 0.36)) * Math.PI) / 180;

// ---- Drawing
function ball(w, look, p, side) {
  const g = w.g, k = eyeOf(w).k, iron = mix(look.silver, look.edge, 0.66), [x, y, z] = p, high = z > WALL, over = high ? 1 - phase(Math.abs(x), 13, 34) : 0, under = (u) => (high ? (WALL + CAP) * (1 - clamp((Math.abs(u) - 13) / 2.5)) : 0);
  cast(w, [...hoop([x, y, z + 6], B * 0.86, 14), ...hoop([x, y, z - 6], B * 0.86, 14)]);
  // Five links of chain: lying on the ground, trailing under the ball in the air, or hanging over the edge of the wall
  const links = []; let q = [x + side * B * 0.8, y - B * 0.45, z - B * 0.3]; for (let i = 0; i < 5; i++) { const dx = lerp(3.6, 0.7, over * clamp((Math.abs(q[0]) - 13) / 2.5)), h = Math.max(under(q[0] + side * dx) + 1.6, q[2] - 6.2), flat = clamp(1 - (q[2] - h) / 5); links.push([q, [q[0] + side * (dx + 2.8 * flat), q[1] - 0.8 + flat * (i % 2 ? 2.2 : -0.8), h]]); q = links.at(-1)[1]; }
  w.paint([x, y - 4, z], () => {
    for (const [i, [a, b]] of links.entries()) { const s = w.p(a), e = w.p(b), m = [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2], turn = Math.atan2(e[1] - s[1], e[0] - s[0]), rx = Math.hypot(e[0] - s[0], e[1] - s[1]) * 0.66, ry = (i % 2 ? 1 : 2.3) * k; g.ellipse(m, rx, ry, { stroke: look.edge, thick: 1.6 * k + 1.8 * g.px }, turn).ellipse(m, rx, ry, { stroke: mix(look.silver, look.edge, 0.4), thick: 1.6 * k }, turn); }
    const c = w.p(p), r = B * k, rests = over * clamp(1 - (z - WALL - CAP - B) / 16); if (rests > 0) g.ellipse(w.p([x + 1, y + 1, WALL + CAP]), r * 0.94, r * 0.94 * eyeOf(w).se, { fill: look.shadow, alpha: 0.5 * rests });
    g.circle(c, r + 0.8 * g.px, { fill: look.edge }).circle(c, r, { fill: g.radial(c, r * 1.12, [[0, shade(iron, 0.5)], [0.22, shade(iron, 0.2)], [0.6, iron], [1, shade(iron, -0.55)]], [c[0] - r * 0.4, c[1] - r * 0.45]) });
    g.arc(c, r * 0.86, 0.35, 1.5, { stroke: mix(look.ground, look.silver, 0.45), thick: r * 0.07, alpha: 0.55 });
    g.ellipse([c[0] - r * 0.4, c[1] - r * 0.48], r * 0.17, r * 0.1, { fill: shade(look.silver, 0.6), alpha: 0.85 }, -0.7);
  });
}
function yards(w, look) {
  const stone = mix(look.paper, look.wood, 0.1), dark = shade(stone, -0.5), cap = shade(stone, 0.18), mid = (FRONT + BACK) / 2, deep = BACK - FRONT;
  w.paint([0, 0, 0], () => { // the ground of the yards: flagstones
    const g = w.g, base = mix(look.wood, look.paper, 0.3), q = (a, b, c, d) => [[a, c, 0], [b, c, 0], [b, d, 0], [a, d, 0]].map(w.p); g.poly(q(-OUT, OUT, FRONT, BACK), { fill: base, stroke: look.edge, width: 1.3 });
    range(5, (r) => range(12, (i) => { const x = -OUT + i * 26 - (r % 2) * 13, y = FRONT + r * 24; if (x > OUT - 2) return; g.poly(q(Math.max(-OUT, x + 0.6), Math.min(OUT, x + 25.4), y + 0.6, y + 23.4), { fill: shade(base, (hash(i, r) - 0.5) * 0.16), stroke: shade(base, -0.4), width: 0.7 }); }));
  }, { layer: -3 });
  for (const [x, t] of [[-(IN + OUT) / 2, OUT - IN], [0, 2 * HALF], [(IN + OUT) / 2, OUT - IN]]) {
    cast(w, [-1, 1].flatMap((i) => [FRONT, BACK].flatMap((y) => [[x + (i * t) / 2, y, 0], [x + (i * t) / 2, y, WALL + CAP]])));
    w.box({ at: [x, mid, 0], size: [t, deep, WALL], color: stone, layer: -0.4 });
    w.box({ at: [x, mid - 1, WALL], size: [t + 5, deep + 5, CAP], color: cap, layer: -0.3 });
    const cut = range(7, (i) => 16 * (i + 1)).filter((z) => z < WALL);
    w.line(cut.map((z) => [[x - t / 2, FRONT, z], [x + t / 2, FRONT, z]]), { stroke: dark, width: 0.9, alpha: 0.75, layer: -0.35 });
    w.line(cut.filter((_, i) => i % 2).map((z) => [[x + (hash(z, x) - 0.5) * 6, FRONT, z - 16], [x + (hash(z, x) - 0.5) * 6, FRONT, z]]), { stroke: dark, width: 0.9, alpha: 0.75, layer: -0.35 });
  }
  w.box({ at: [0, BACK + 9, 0], size: [2 * OUT, 18, WALL], color: stone, layer: -0.6 }).box({ at: [0, BACK + 9, WALL], size: [2 * OUT + 5, 23, CAP], color: cap, layer: -0.58 });
  const rows = range(7, (r) => r);
  w.line(rows.slice(1).map((r) => [[-IN, BACK, r * 16], [IN, BACK, r * 16]]), { stroke: dark, width: 0.8, alpha: 0.42, layer: -0.55 });
  w.line(rows.flatMap((r) => range(9, (i) => -IN + 14 + i * 29 + (r % 2) * 14).filter((x) => x < IN).map((x) => [[x, BACK, r * 16], [x, BACK, r * 16 + 16]])), { stroke: dark, width: 0.8, alpha: 0.42, layer: -0.55 });
}
/** Years scratched into the wall beside each prisoner. A stroke appears as a ball lands, and is rubbed out as one crosses the wall. */
function tally(w, look, side, n) {
  w.decal([side * 89, BACK - 0.2, 92], [1, 0, 0], [0, 0, -1], (g) => range(3, (i) => {
    const v = clamp(n - i); if (v < 0.01) return; const x = (i - 1) * 9.5, a = [x + 1.4 + hash(i, 3), -11], b = [x - 1.2 + hash(i, 6), 11], e = [lerp(a[0], b[0], v), lerp(a[1], b[1], v)];
    g.line([[a[0] + 0.9, a[1] + 0.5], [e[0] + 0.9, e[1] + 0.5]], { stroke: shade(look.paper, 0.5), thick: 2 }).line([a, e], { stroke: mix(look.wood, look.edge, 0.65), thick: 2.7 });
  }), { layer: -0.5 });
}
function gate(w, look, up) { // iron bars that sink into the ground
  if (up < 0.004) return; const top = up * 104, iron = mix(look.silver, look.edge, 0.62);
  for (const s of [-1, 1]) {
    range(8, (i) => w.cylinder({ at: [s * (HALF + 7 + i * 14.1), FRONT + 5, 0], r: 1.9, h: top, color: iron }));
    for (const z of [top - 10, top - 62]) if (z > -4) w.box({ at: [(s * (HALF + IN)) / 2, FRONT + 3, Math.max(0, z)], size: [IN - HALF, 2, Math.min(4.4, z + 4.4)], color: shade(iron, 0.12) });
  }
}

// ---- The camera
const sight = (s, tall) => ({ yaw: s.yaw + (tall ? s.turn : 0), pitch: s.pitch + (tall ? s.tip : 0) });
const box = (c, tall, pts, [t, r, b, l] = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight({ tip: 18, turn: 0, ...c }, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), x0 = Math.min(...x) - l, y0 = Math.min(...y) - t; return [x0, y0, Math.max(...x) + r - x0, Math.max(...y) + b - y0]; };
const shot = (c, more, pts, pad, ptsT = pts, padT = pad) => ({ set: { ...c, ...more }, frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
const block = (a, b, z = WALL, y = FRONT) => [[a, y, 0], [b, y, 0], [a, BACK, z], [b, BACK, z]];
const HOUSE = [...block(-OUT, OUT), [0, -24, 144], [0, -112, 0]], SNUG = [...block(-108, 108), [0, -34, 144], [0, -112, 0]], YARD = (s, z = WALL) => (s < 0 ? block(-OUT, 6, z) : block(-6, OUT, z));

export default {
  ask: "How can two people both choose well and both end up worse off?",
  opening: { yaw: 0, pitch: 14, tip: 18, turn: 0, a: 0, b: 0, bars: 0 },
  frame: [-150, -150, 300, 190], tall: [-150, -170, 300, 230],
  title: { ...shot({ yaw: -6, pitch: 20, tip: 20, turn: -14 }, { bars: 1 }, HOUSE, [4, 4, 0, 4], SNUG), at: "bl", room: [0.14, 0.125, 0.99, 0.775], tallRoom: [0, 0.13, 1, 0.82] },
  beats: [
    { say: "Red and Blue are caught with a stolen coin and locked up apart. Each iron ball is a year in jail. For now they have one each.", at: "l", ...shot({ yaw: 5, pitch: 34, tip: 12, turn: 15 }, {}, HOUSE, [10, 0, 4, 0], SNUG), tallRoom: [0, 0.13, 1, 0.86] },
    { say: "Both are offered the same deal. Point at your partner, and your year goes over the wall to them.", at: "tl", room: [0.3, 0.07, 1, 1], ...shot({ yaw: -5, pitch: 12 }, { a: 0.47 }, [[-98, 28, 59], [42, 28, 59], [0, 0, 202]], [0, 0, 0, 0], [[-98, 28, 24], [44, 28, 24], [0, 0, 204]], [0, 0, 0, 0]) },
    { say: "An extra ball on the wall rolls down after it. Red goes free, and Blue now has three years.", at: "r", ...shot({ yaw: 7, pitch: 20 }, { a: 1 }, [...block(-104, OUT), [0, 34, 140]], [2, 0, 4, 0], [...block(-34, OUT), [0, 34, 140]], [2, 0, 4, 0]) },
    { say: "Now think it through as Red. She can’t see over the wall. If Blue stays silent she has one year, and pointing gets rid of it.", at: "l", ...shot({ yaw: 6, pitch: 12 }, { a: 0.4 }, [...YARD(-1), [-50, ROW, 168]], [12, 0, 5, 0]) },
    { say: "If Blue points at her, she has three. Pointing still gets rid of one. So she points, whatever he does.", at: "l", ...shot({ yaw: 6, pitch: 25, tip: 14 }, { a: 0.4, b: 1 }, [...YARD(-1), [-50, ROW, 168]], [12, 0, 5, 0]) },
    { say: "Blue has the same deal, so he thinks the same way. He points too.", at: "r", ...shot({ yaw: -7, pitch: 13 }, { a: 1, b: 0.4 }, [...YARD(1), [50, ROW, 168]], [22, 0, 5, 0]) },
    { say: "All four balls are down, and both serve two years.", at: "bl", size: "l", ...shot({ yaw: -4, pitch: 38, tip: 12, turn: -16 }, { a: 1, b: 1 }, HOUSE, [24, 4, 6, 4], SNUG), room: [0, 0.04, 1, 0.77], tallRoom: [0, 0.13, 1, 0.87] },
    { say: "Had both stayed silent, each would serve one. But pointing always saves a year, and neither can stop the other. Each got rid of one year and was handed two.", at: "r", ...shot({ yaw: -9, pitch: 62, tip: -4, turn: -13 }, {}, HOUSE, [22, 14, 4, 0], [...block(-112, 112), [0, -112, 0]], [8, 0, 4, 0]), tallRoom: [0, 0.12, 1, 0.84] },
  ],
  play: { say: "Raise or lower each pointing hand. Count the balls in both yards, and look for a way to help yourself without hurting your partner.", at: "bl", ...shot({ yaw: 5, pitch: 28, tip: 16, turn: 9 }, { b: 1 }, HOUSE, [26, 4, 8, 4], [...block(-122, 122), [0, -34, 144], [0, -112, 0]]), tallRoom: [0, 0.13, 1, 0.86] },
  handles: [["a", -1, "Red points at Blue"], ["b", 1, "Blue points at Red"]].map(([key, side, label]) => ({ key, min: 0, max: 1, step: 1, glide: true, label, from: 9, value: (s) => `${s[key] > 0.5 ? "Pointing" : "Silent"}. Red serves ${years(s.a, s.b)}, Blue serves ${years(s.b, s.a)}`, at: (s, env) => space({ look: {} }, sight(s, env.tall)).p(hand(side, s[key])) })),
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, w = space(g, sight(s, env.tall));
    yards(w, look);
    for (const [side, mine, theirs, coat] of [[-1, s.a, s.b, look.red], [1, s.b, s.a, look.blue]]) {
      tally(w, look, side, 1 - part(mine, 0.55, 0.64) + part(theirs, 0.8, 0.88) + part(theirs, 0.92, 1));
      const at = stand(side), h = hand(side, mine); // Red points with her left hand, Blue with his right: the one beside the wall
      person(w, look, { at, coat, face: (facing(side, mine) * 180) / Math.PI, hat: side < 0 ? "scarf" : "none", hatColor: side < 0 ? shade(look.wheat, 0.1) : undefined, reach: side < 0 ? [h, null] : [null, h] });
      ball(w, look, own(side, mine), side * (1 - 2 * part(mine, 0.45, 0.7))); ball(w, look, extra(side, mine), side);
    }
    gate(w, look, s.bars); coin(w, look, lying([0, -88, 0], -14));
    w.done();
  },
  notes: {
    answer: "In a prisoner’s dilemma, each person has one choice that is better for them whatever the other does. Telling on your partner always saves you a year, so both tell. But it costs the partner two years, and that comes back to you. Both serve two years, when silence would have cost each of them one.",
    meet: [
      ["A TV game show", "At the end of the British show Golden Balls, two players each chose split or steal. If both stole, both went home with nothing."],
      ["Arms races", "Two rival countries would both be richer with fewer weapons. Neither wants to be the one that stops first."],
      ["Doping in sport", "If nobody cheats, the race is fair and healthy. Each rider fears that the others are cheating, and many have given in."],
      ["Playing again", "When the same two people meet many times, silence can win. In Robert Axelrod’s computer contests around 1980, the winner began by cooperating and then copied the other player’s last move."],
    ],
    number: ["1 for 2", "Every time one of them points, it saves that person one year and costs the other two. That is why the total goes up."],
    wrong: ["They end up worse off because they are foolish or mean.", "Each one makes the choice that is better for them in both cases. The trouble is the deal, which lets you save one year by giving someone else two."],
    about: { name: "Prisoner's dilemma", wiki: "https://en.wikipedia.org/wiki/Prisoner%27s_dilemma" }, see: ["economics/tragedy-of-the-commons", "economics/auction", "voting/median-voter"],
  },
};
