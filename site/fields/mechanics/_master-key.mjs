// A lock whose pins are split twice, and the board its keys hang on.
// Page units, as in parts.mjs: x runs into the lock, y is down, 0 is the line between the plug and the body, the plug turns about y = 50.
// A pin that is split at height c lets the plug turn for a key cut to depth c. Here every pin is split at two heights: the room's and the master's.
import { TAU, add, clamp, hash, lerp, phase, polar, range, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { LOCK, PUSH, key, pin, pinTip, push } from "./parts.mjs";

export const MASTER = [35, 49, 28, 42, 56];
export const ROOMS = [[49, 28, 42, 56, 35], [28, 42, 56, 35, 49], [56, 35, 49, 28, 42]];
const LEVELS = [28, 35, 42, 49, 56], AXIS = LOCK.axis, W = LOCK.r + 1.5, AWAY = 330;
export const X = (i) => LOCK.first + i * LOCK.gap, LONG = X(4) + 42;
export const brass = (look) => shade(look.ground, -0.2), slice = (look) => shade(look.ground, -0.06);
/** How far out a key is, in units, when its number is k. It turns back first, then leaves, and is gone before the halfway mark so the next key never meets it. */
export const outOf = (k) => AWAY * phase(k, 0.1, 0.48);
const free = (k) => 1 - phase(k, 0, 0.1);

/** Where the pins of a lock stand. keys: [{ cuts, k }], k: 0 home, 1 away. twice: 0 to 1, whether the second split is there. */
export function pins(room, keys, twice) {
  const tips = room.map((_, i) => Math.min(LOCK.rest, ...keys.map((q) => (q.k > 0.99 ? LOCK.rest : pinTip(i, outOf(q.k), q.cuts)))));
  const miss = Math.max(...tips.map((t, i) => Math.min(Math.abs(t - room[i]), twice > 0.5 ? Math.abs(t - MASTER[i]) : 99)));
  return { tips, fits: miss < 0.8 };
}
/** How far the plug really turns when the hand asks for `turn` radians. */
export function turned(room, keys, twice, turn) {
  const home = Math.max(0, ...keys.map((q) => free(q.k)));
  return pins(room, keys, twice).fits ? turn * home : Math.min(turn, 0.045) * home;
}
const tilted = (g, t, fn) => (Math.abs(Math.cos(t)) < 0.03 ? g : g.with({ at: [0, AXIS * (1 - Math.cos(t))], scale: [1, Math.cos(t)] }, fn));

/** The pieces of pin stack i for a key that holds its point at `tip`: [top, bottom, color, pointed]. From the key up: the pin, the thin slice, the driver. */
function pieces(look, room, i, tip, twice) {
  const r = room[i], m = MASTER[i], lo = Math.min(r, m), hi = Math.max(r, m), was = r > m ? look.cream : shade(look.steel, -0.18);
  if (twice <= 0) return [[tip - r, tip, look.cream, true], [tip - r - LOCK.driver, tip - r, shade(look.steel, -0.18), false]];
  return [[tip - lo, tip, look.cream, true], [tip - hi, tip - lo, mix(was, slice(look), clamp(twice)), false], [tip - r - LOCK.driver, tip - hi, shade(look.steel, -0.18), false]];
}
const show = (g, x, [y0, y1, color, tip]) => pin(g, g.look, x, y0, y1, { color, tip });

/** A key with its room number, or the master key. */
export function roomKey(g, look, { cuts, name, turn = 0, at = [0, 0], up = false }) {
  key(g, look, { at, cuts, turn, bow: name ? "square" : "ring", color: name ? look.steel : brass(look) });
  if (name) g.with({ at }, () => tilted(g, turn, () => g.type(name, [-62, 56], 44, { fill: look.ink, rot: up ? -Math.PI / 2 : 0 })));
}

/** The door the lock sits in, cut through its thickness. cut: 0 the door runs off the page, 1 only the piece around the lock. slab: 1 only what the lock itself covers, for when the door is seen edge on. */
function door(g, look, cut, slab) {
  const DOOR = lerp(460, 372, cut), y0 = lerp(lerp(-900, -92, cut), -140, slab), y1 = lerp(lerp(900, 128, cut), 118, slab), w = [[0, y0], [DOOR, y0], [DOOR, y1], [0, y1]], tone = look.wood;
  g.poly(w, { fill: tone }).with({ clip: w }, () => g.line(range(32, (i) => through(range(25, (k) => [i * 14.6 + 5 * hash(i, 3) + 3.2 * Math.sin(k * 0.7 + i * 0.35), -960 + k * 80]), 4)), { stroke: shade(tone, -0.34), width: 0.9, alpha: 0.6 }).line([[2, y0], [2, y1]], { stroke: shade(tone, 0.4), thick: 2.4, alpha: 0.8 })); g.poly(w, { stroke: look.edge, width: 1.6 });
}

/** The lock cut open along its length. keys: [{ cuts, k, name }]. crop: how much of the top is cut away. */
export function section(g, look, { at = [0, 0], room, keys, twice = 1, turn = 0, line = 0, name, cut = 0, slab = 0, alpha = 1 }) {
  const { tips } = pins(room, keys, twice), t = turned(room, keys, twice, turn), top = -146 + 70 * cut, dark = shade(look.iron, -0.62), L = LONG, plug = shade(look.bronze, -0.62);
  return g.with({ at, alpha }, () => {
    door(g, look, cut, slab);
    const shell = [[0, top], [L + 16, top], [L + 16, 122], [0, 122]], face = [[0, 0], [L, 0], [L, 100], [0, 100]];
    g.poly(shell, { fill: shade(look.iron, 0.1), stroke: look.edge, width: 1.5 }).hatch(shell, { gap: 9, stroke: shade(look.iron, -0.45), width: 1, alpha: 0.75 });
    g.poly(face, { fill: g.linear([0, 0], [0, 100], [[0, shade(look.bronze, -0.3)], [0.35, shade(look.bronze, 0.22)], [1, shade(look.bronze, -0.42)]]), stroke: look.edge, width: 1.3 });
    const wells = range(5, (i) => [[X(i) - W, top], [X(i) + W, top], [X(i) + W, 0.6], [X(i) - W, 0.6]]); g.poly(wells, { fill: dark, stroke: look.edge, width: 1 });
    tilted(g, t, () => {
      g.poly(face, { fill: shade(look.bronze, 0.12), stroke: look.edge, width: 1.3 }).hatch(face, { gap: 9, slope: Math.PI / 4, stroke: shade(look.bronze, -0.45), width: 1, alpha: 0.6 });
      for (let i = 0; i < 5; i++) g.rect(X(i) - W, 0, 2 * W, 50, { fill: plug });
      g.poly([[0, 18], [L - 8, 18], [L - 8, 92], [0, 92]], { fill: plug, stroke: look.edge, width: 1 }).line(range(5, (i) => [[[X(i) - W, 0], [X(i) - W, 18]], [[X(i) + W, 0], [X(i) + W, 18]]]).flat(), { stroke: look.edge, width: 1 });
    });
    for (const q of keys) { const o = outOf(q.k); if (o < AWAY - 1) g.with({ alpha: 1 - phase(o, 210, AWAY) }, () => roomKey(g, look, { at: [-o, 0], cuts: q.cuts, name: q.name, turn: t })); }
    const all = room.map((_, i) => pieces(look, room, i, tips[i], twice)), low = (p) => (p[0] + p[1]) / 2 > 0;
    tilted(g, t, () => all.forEach((ps, i) => ps.filter((p) => t < 0.06 || low(p)).filter((p, j) => j < ps.length - 1).forEach((p) => low(p) && show(g, X(i), p))));
    g.with({ clip: [[-20, top], [L + 40, top], [L + 40, 200], [-20, 200]] }, () => all.forEach((ps, i) => { const d = ps.at(-1); g.spring([X(i), LOCK.top], [X(i), d[0]], { turns: 7, r: 8, thick: 2, color: look.steel }); ps.forEach((p) => (p === d || !low(p)) && show(g, X(i), p)); }));
    g.line([[-0.1, top], [-0.1, 0]], { stroke: look.edge, width: 1.4 });
    if (name) g.circle([329, 23], 27, { fill: look.cream, stroke: look.edge, width: 1.3 }).type(name, [329, 25], 42, { fill: look.ink });
    if (line > 0) g.line([[-26, 0], [L + 16, 0]], { stroke: look.cream, width: 4.5, alpha: line, cap: "butt" }).line([[-26, 0], [L + 16, 0]], { stroke: look.edge, width: 1.4, alpha: line, dash: [7, 5], cap: "butt" });
  });
}

/** The lock seen from its end, cut through pin i, with a key of this depth in it. The plug has turned by `turn`. */
export function endOn(g, look, { at, room, i, cuts, turn = 0, master = false, alpha = 1, top = -230 }) {
  const C = [0, AXIS], r = 50, body = [...range(41, (k) => polar(74, -0.88 + ((Math.PI + 1.76) * k) / 40, C)), [-47, -230], [47, -230]], blade = master ? brass(look) : look.steel, ps = pieces(look, room, i, cuts[i], 1), low = (p) => (p[0] + p[1]) / 2 > 0;
  return g.with({ at, alpha }, () => g.with({ clip: [[-140, top], [140, top], [140, 200], [-140, 200]] }, () => {
    g.poly(body.map((q) => add(q, [9, 12])), { fill: look.shadow, alpha: 0.28 }).poly(body, { fill: shade(look.iron, 0.1), stroke: look.edge, width: 1.6 }).hatch(body, { gap: 9, stroke: shade(look.iron, -0.45), width: 1, alpha: 0.75 });
    g.rect(-W, LOCK.top, 2 * W, -LOCK.top + 8, { fill: shade(look.iron, -0.62), stroke: look.edge, width: 1 });
    g.spring([0, LOCK.top], [0, ps.at(-1)[0]], { turns: 7, r: 8, thick: 2, color: look.steel });
    g.with({ at: C, rot: turn }, () => g.with({ at: [0, -AXIS] }, () => {
      const disc = range(72, (k) => polar(r, (k / 72) * TAU, C)); g.poly(disc, { fill: shade(look.bronze, 0.12), stroke: look.edge, width: 1.6 }).hatch(disc, { gap: 9, slope: Math.PI / 4, stroke: shade(look.bronze, -0.45), width: 1, alpha: 0.6 });
      g.with({ clip: disc }, () => { g.poly([[-W, -4], [W, -4], [W, 60], [0, 67], [-W, 60]], { fill: shade(look.bronze, -0.62), stroke: look.edge, width: 1 }).rect(-7, 16, 14, 76, { fill: shade(look.bronze, -0.62), stroke: look.edge, width: 1 }); g.rect(-5, cuts[i], 10, 88 - cuts[i], { fill: g.linear([-5, 0], [5, 0], [[0, shade(blade, 0.35)], [1, shade(blade, -0.2)]]), stroke: look.edge, width: 1.2 }); ps.filter(low).forEach((p) => show(g, 0, p)); });
      g.poly(disc, { stroke: look.edge, width: 1.6 });
    }));
    if (top > -200) g.line([[-47, top + 0.8], [47, top + 0.8]], { stroke: look.edge, width: 1.6 });
    ps.filter((p) => !low(p)).forEach((p) => show(g, 0, [p[0], Math.min(p[1], 0), p[2], false]));
    if (turn > 0.02) push(g, look, { at: C, r: 62, a0: -Math.PI / 2 + 0.32, a1: -Math.PI / 2 + 0.32 + turn, width: PUSH * 0.45 });
  }));
}

/** The key board of a small hotel. Keys hang by their holes. */
export const HOOK = (n) => [((n % 6) - 2.5) * 150, Math.floor(n / 6) * 540 - 330], BRASS = 3;
export function board(g, look, { alpha = 1 }) {
  const w = [[-500, -470], [500, -470], [500, 590], [-500, 590]], tone = look.wood;
  return g.with({ alpha }, () => {
    g.poly(w.map((q) => add(q, [16, 22])), { fill: look.shadow, alpha: 0.4 }).poly(w, { fill: tone, stroke: look.edge, width: 1.6 });
    g.with({ clip: w }, () => g.line(range(67, (i) => through(range(9, (k) => [-520 + k * 130, -470 + i * 16 + 7 * hash(i, 4) + 5 * Math.sin(k * 0.8 + i * 0.4)]), 5)), { stroke: shade(tone, -0.34), width: 0.9, alpha: 0.6 }).line([[-500, 74], [500, 74]], { stroke: shade(tone, -0.6), thick: 5 }).line([[-500, 79], [500, 79]], { stroke: shade(tone, 0.3), thick: 1.6, alpha: 0.7 }).line([[-496, 590], [-496, -466], [500, -466]], { stroke: shade(tone, 0.35), thick: 3, alpha: 0.8 }));
    for (let n = 0; n < 12; n++) {
      const [x, y] = HOOK(n), room = n > BRASS ? n : n + 1, main = n === BRASS, last = [2, 0, 4, 1, 3], cuts = main ? MASTER : n < 3 ? ROOMS[n] : range(5, (i) => LEVELS[Math.floor(5 * hash(n * 7 + i, last[i]))]), hole = main ? [-84 - 26, 55] : [-104 - 11, 55], sway = 0.035 * Math.sin(n * 2.4);
      const paint = (o) => g.with({ at: [x + o[0], y + o[1]], rot: Math.PI / 2 + sway }, () => g.with({ at: [-hole[0], -hole[1]] }, () => (o[2] ? key(g, { ...look, edge: look.shadow }, { cuts, bow: main ? "ring" : "square", color: look.shadow }) : roomKey(g, look, { cuts, name: main ? null : String(room), up: true }))));
      g.with({ alpha: 0.35 }, () => paint([11, 13, true])); paint([0, 0]);
      g.line([[x, y - 26], [x, y - 6]], { stroke: look.edge, thick: 9, cap: "round" }).line([[x, y - 26], [x, y - 6]], { stroke: shade(look.bronze, 0.3), thick: 5.5, cap: "round" }).circle([x, y - 28], 9, { fill: look.bronze, stroke: look.edge, width: 1.2 });
    }
  });
}
