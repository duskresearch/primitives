// A flock on five wires. The wires are pulled tight and sag under each bird's load, worked out from where every bird stands.
import { P, clamp, hash, lerp, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";
import { BIRD, curve, text } from "./parts.mjs";

export const SMALL = 0.155, ROW = 3, W = 1000, H = 1414;
const FEET = [304, 409], WIRES = range(5, (i) => 150 + i * 140), ENDS = [-900, 1900];
const rel = (pts) => pts.map(([x, y]) => [x - FEET[0], y - FEET[1]]);
const BODY = rel(curve(BIRD.body, { closed: true, n: 14 })), WING = rel(curve(BIRD.wing, { closed: true, n: 14 }).slice(4, 42)), LEGS = [6, -40].flatMap((d) => [curve(BIRD.legs, { n: 5 }), ...BIRD.toes].map((l) => rel(l.map(([x, y]) => [x + d, y])))), EYE = rel([BIRD.eye])[0], BEAK = rel([[512, 110]])[0], CROWN = rel([[392, 40]])[0];
/** Where each bird of the flock sits when nothing is going on: [row, x, flip, lean, place from the right]. */
const FLOCK = range(5, (r) => { const xs = range(18, (i) => i).filter((i) => hash(i + r * 31, 3) > 0.13 && !(r === ROW && Math.abs(-430 + i * 106 + (hash(i + r * 40, 4) - 0.5) * 46 + 40 - 640) < 30)); return xs.map((i, n) => ({ r, x: -430 + i * 106 + (hash(i + r * 40, 4) - 0.5) * 46 + (r % 2) * 40, flip: hash(i + r * 23, 5) > 0.42 ? 1 : -1, lean: (hash(i + r * 17, 6) - 0.5) * 0.2, rank: xs.length - 1 - n, seed: i + r * 19 })); }).flat();
const shape = (b) => { const c = Math.cos(b.lean), n = Math.sin(b.lean); return ([x, y]) => { const u = x * b.flip * b.k, v = y * b.k; return [b.p[0] + u * c - v * n, b.p[1] + u * n + v * c]; }; };

/** Every bird with its place on its wire, and the wires. hero is the one bird the page is about. */
export function flock(s) {
  const k = s.k, lift = (r) => (r < ROW ? -640 * smooth(clamp((s.up - 0.38 - r * 0.04) / 0.18)) : 0); // the upper wires come and go in one quick move, between two lines of words
  const birds = FLOCK.map((b) => {
    let x = lerp(b.x, 430 - b.rank * 71 + (hash(b.seed, 9) - 0.5) * 22, smooth(clamp(s.alone * 1.3 - (b.r % 3) * 0.12)));
    const over = b.r > ROW ? 0 : b.r === ROW ? 1 : clamp((400 * k - 140 * (ROW - b.r) + 70) / 90), d = x - s.hx, R = over * (d < 0 ? k * 235 + 34 : k * (b.r === ROW ? 345 : 230) + 28), L = 720; // the others shuffle along to make room
    if (Math.abs(d) < L) x += Math.tanh(d / 12) * R * (1 - Math.abs(d) / L);
    return { ...b, x, k: SMALL };
  });
  const hero = { r: ROW, x: s.hx, flip: -1, lean: 0, k }, load = (b) => 0.0034 * (b.k / SMALL) ** 2, [A, B] = ENDS;
  const wire = WIRES.map((y, r) => { const on = [...birds.filter((b) => b.r === r), ...(r === ROW ? [hero] : [])]; return (x) => y + lift(r) + on.reduce((q, b) => q + (load(b) * (x < b.x ? (x - A) * (B - b.x) : (b.x - A) * (B - x))) / (B - A), 0); });
  for (const b of [...birds, hero]) b.p = [b.x, wire[b.r](b.x) - 1];
  return { birds, hero, wire };
}
export const beak = (h) => shape(h)(BEAK), crown = (h) => shape(h)(CROWN);

/** Paint through a blur of `spread` units, the way the edge of your view sees it. The shape is drawn off the page and only its soft shadow falls on it. */
function soft(g, spread, color, paint) {
  const c = g.ctx, m = c.getTransform?.(), z = m ? Math.hypot(m.a, m.b) : 1;
  if (spread * z < 0.4) return paint(color);
  const away = 6000; c.save(); c.shadowColor = color; c.shadowBlur = 2 * spread * z; c.shadowOffsetX = away * z; c.shadowOffsetY = 0;
  g.with({ at: [-away, 0] }, () => paint(color)); c.restore();
}
/** The whole picture. spread: 0 sharp. near: [x, y, r] draws only what is around there. */
export function scene(g, look, s, F, { spread = 0, near = null, span }) {
  const seen = (c, solid = true) => near ? g.radial([near[0], near[1]], near[2], solid ? [[0, c], [0.8, c], [1, alpha(c, 0)]] : [[0, c], [0.42, c], [0.6, alpha(c, 0.6)], [0.8, alpha(c, 0)], [1, alpha(c, 0)]]) : c; // the sharp patch fades out toward its rim, the paper sooner than the ink
  const paper = seen(mix(look.yellow, look.black, s.night), false), pale = mix(look.black, mix(look.yellow, look.black, 0.2), s.pale), ink = (color, fn) => (near ? fn(seen(color)) : soft(g, spread, color, fn)), close = (b) => (near ? Math.hypot(b.p[0] - near[0], b.p[1] - 30 - near[1]) < near[2] + 420 * b.k : b.p[0] > span[0] - 90 && b.p[0] < span[1] + 90);
  const xs = range(61, (i) => lerp(span[0], span[1], i / 60)), hero = F.hero, others = F.birds.filter(close), cut = 1 - clamp(spread / 4);
  const wires = F.wire.map((y, r) => (r === ROW ? [...xs, hero.x].sort((a, b) => a - b) : xs).map((x) => [x, y(x)]));
  if (near) g.circle([near[0], near[1]], near[2], { fill: paper });
  ink(mix(look.black, look.yellow, 0.28), (c) => g.line(wires, { stroke: near ? seen(mix(look.black, look.yellow, 0.28), false) : c, thick: 2.6 }));
  const paint = (list, color) => { if (!list.length) return; const maps = list.map(shape); ink(color, (c) => { list.forEach((b, i) => i && b.k === list[0].k ? 0 : g.line((b.k === SMALL ? maps : [maps[i]]).flatMap((m) => LEGS.map((l) => l.map(m))), { stroke: c, thick: Math.max(1.4, 7 * b.k) })); g.poly(maps.map((m, i) => { const p = BODY.map(m); return list[i].flip < 0 ? p.reverse() : p; }), { fill: c, rule: "nonzero" }); });
    if (cut > 0.01) { g.line(maps.map((m) => WING.map(m)), { stroke: paper, thick: list[0].k * 5.5, alpha: cut }); list.forEach((b, i) => g.circle(maps[i](EYE), 8 * b.k, { fill: paper, alpha: cut })); } };
  paint(others, pale); if (close(hero)) paint([hero], s.night ? shade(look.black, -0.4) : look.black); // on black paper you can still find it, if you know where to look
  if (s.cherry > 0.01) { // it swings in on its stem and hangs from the beak
    const tip = beak(hero), u = smooth(s.cherry), r = lerp(11, 24, smooth(s.out)), z = r / 11, c = P([tip[0] - 420, tip[1] - 520], [tip[0] - 2 * z, tip[1] + 27 * z], u), q = [c[0] + 3 * z, c[1] - 27 * z]; c[0] += Math.sin(u * 9) * 26 * (1 - u);
    ink(look.enamel, (p) => g.line([[c[0], c[1] - 8 * z], [c[0] + z, c[1] - 18 * z], q], { stroke: p, thick: 2 * z })); ink(look.red, (p) => g.circle(c, r, { fill: p }));
    if (cut > 0.01) g.wedge(c, r, 0.1, 2.3, { fill: shade(look.red, -0.24), alpha: 0.6 * cut }).circle([c[0] - 4 * z, c[1] - 4 * z], 2.3 * z, { fill: look.paper, alpha: 0.9 * cut });
  }
  if (s.out > 0.01) lettering(g, look, (1 - smooth(s.out)) * 700, spread, ink);
}
const SMALLPRINT = ["Saturday 12 June, from first light until eight. Bring something to write with.", "Meet by the green boat on the quay. We walk under the wires to the cherry trees.", "Count every bird you see and hear for one hour. Write it down, even if it is only one."];
function lettering(g, look, down, spread, ink) {
  const o = { font: SANS, weight: 800, track: -7 }, size = 184, v = clamp(spread / 5);
  g.with({ at: [0, down] }, () => {
    ink(look.black, (c) => ["The big", "bird count"].forEach((l, i) => g.type(l, [50, 960 + i * 158], size, { ...o, fill: c, anchor: "left", base: "alphabetic" })));
    if (v < 1) SMALLPRINT.forEach((t, i) => text(g, look, t, [60 + i * 300, 1206], { width: 270, size: 25, lead: 33, weight: 560, alpha: 1 - v }));
    if (v > 0) ink(mix(look.black, look.yellow, 0.5), (c) => g.with({ alpha: v }, () => g.poly(range(12, (i) => { const x = 60 + Math.floor(i / 4) * 300, y = 1212 + (i % 4) * 33, w = 200 + hash(i, 2) * 65; return [[x, y], [x + w, y], [x + w, y + 14], [x, y + 14]]; }), { fill: c })));
  });
}
