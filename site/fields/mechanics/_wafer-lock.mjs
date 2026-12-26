// The parts of a wafer lock. x runs into the lock from its front face, z is up, and the plug turns about z = 0.
// A wafer is a flat strip of metal, exactly as long as the plug is wide, with a hole for the key. A spring pushes it down, and the key's edge holds it up by the top of the hole.
import { TAU, clamp, hash, lerp, rad, range } from "../../engine/math.mjs";
import { mix, shade, space } from "../../engine/solid.mjs";
import { push } from "./parts.mjs";

export const R = 50, HALF = 18, THICK = 5, LEN = 190, N = [0, 1, 2, 3, 4], X = (i) => 26 + 30 * i;
/** The key's blade: the height of its uncut edge and of its straight edge, and its length. */
export const TOP = 20, LOW = -14, BLADE = 178;
/** Five depths of notch, 4.5 apart. A real wafer has its number stamped on it, and a higher number means a lower hole. */
const deep = (n) => 2 + 4.5 * (n - 1);
export const CODE = { right: [3, 5, 1, 4, 2], wrong: [4, 1, 5, 2, 4] }, RIGHT = CODE.right.map(deep), WRONG = CODE.wrong.map(deep);
/** The hole in wafer i: how high its top edge is when the wafer stands level. It is a little taller than the blade, so the uncut part fits through too. */
export const HOLE = { half: 7, tall: TOP - LOW + 3, top: (i) => TOP - RIGHT[i] };
/** The ear on the wafer's side that the spring pushes on, and the pocket it slides in. The floor of the pocket stops the wafer when there is no key. */
export const EAR = { wide: 8, z0: -6, z1: 0 }, POCKET = { z0: -16, z1: 40 }, REST = POCKET.z0 - EAR.z0;
/** The two grooves in the iron, above and below the plug. */
export const GROOVE = { half: 21.5, deep: 23 }, BODY = 88, SLICE = 30, SLOT = 20.2; // the slot in the plug is a little wider than the wafer, so it fits loosely

/** Height of the key's edge, k units from its shoulder toward the tip. */
export const edge = (k, cuts = RIGHT) => (k > BLADE ? -Infinity : k < 0 ? TOP : Math.min(TOP - Math.max(0, ...cuts.map((d, i) => d - Math.max(0, Math.abs(k - X(i)) - 4) * 1.3)), -10 + (BLADE - k) * 1.3));
/** How far wafer i stands from level: above 0 its top end sticks out of the plug, below 0 its bottom end does. out: how far the key is from home, lift: its play up and down. */
export const stands = (i, out, cuts = RIGHT, lift = 0) => Math.max(REST, ...range(5, (j) => edge(X(i) + out + ((j - 2) * THICK) / 4, cuts) + lift - HOLE.top(i)));

export const show = (g, view, f) => { const w = space(g, view); f(w); w.done(); };
export const spin = (y, z, t) => [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
/** Right and down on a face that looks out of the lock, after a turn. Points on it are [-y, -z]. */
const plane = (t) => { const a = spin(-1, 0, t), b = spin(0, -1, t); return [[0, ...a], [0, ...b]]; };
const round = (r, n = 84) => range(n, (i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]), yz = (list) => list.map(([y, z]) => [-z, y]);
const end = (s) => range(9, (j) => { const y = s * lerp(-HALF, HALF, j / 8); return [y, s * Math.sqrt(R * R - y * y)]; }), hole = (i) => yz([[-HOLE.half, HOLE.top(i)], [HOLE.half, HOLE.top(i)], [HOLE.half, HOLE.top(i) - HOLE.tall], [-HOLE.half, HOLE.top(i) - HOLE.tall]]);
const STRIP = [...end(1), ...end(-1), [-HALF, EAR.z0], [-HALF - EAR.wide, EAR.z0], [-HALF - EAR.wide, EAR.z1], [-HALF, EAR.z1]], WAFER = yz(STRIP);
const BORE = (() => { const r = R + 0.8, q = R + GROOVE.deep, a = Math.asin(GROOVE.half / r), b = Math.asin(GROOVE.half / q), at = (r, t) => [-r * Math.cos(t), r * Math.sin(t)]; return [...range(9, (i) => at(q, lerp(-b, b, i / 8))), ...range(49, (i) => at(r, lerp(a, Math.PI - a, i / 48))), ...range(9, (i) => at(q, Math.PI + lerp(-b, b, i / 8))), ...range(49, (i) => at(r, lerp(Math.PI + a, TAU - a, i / 48)))]; })();
/** Hatching for a cut face, worked out once: the pieces of slanted lines that lie inside a shape. */
const hatch = (inside, gap, slope) => { const out = [], d = [Math.cos(slope), Math.sin(slope)], n = [-d[1], d[0]]; for (let c = -96; c <= 96; c += gap) { let from = null; for (let t = -96; t <= 96; t += 1) { const p = [n[0] * c + d[0] * t, n[1] * c + d[1] * t], ok = inside(...p); if (ok && !from) from = p; if (!ok && from) { out.push([from, p]); from = null; } } } return out; };
const IRON = hatch((a, b) => Math.hypot(a, b) < BODY - 1 && Math.hypot(a, b) > R + 1.5 && !(Math.abs(a) < GROOVE.half + 0.7 && Math.abs(b) < R + GROOVE.deep + 0.7), 7.5, Math.PI / 4);
const BRONZE = hatch((a, b) => Math.hypot(a, b) < R - 1 && Math.abs(a) > SLOT + 1 && !(a > 0 && a < HALF + EAR.wide + 1.6 && b > -POCKET.z1 - 1 && b < -POCKET.z0 + 1), 7.5, -Math.PI / 4);

/** One wafer. x: its front face. lift: how far it has slid along its own length. */
export function wafer(w, look, i, { x, y = 0, z = 0, lift = 0, turn = 0, h = THICK, layer = 0, color = look.cream }) {
  const t = rad(turn), [dy, dz] = spin(0, lift, t), at = [x, y + dy, z + dz], [u, v] = plane(t);
  w.extrude({ at, axis: "x", turn: [["x", turn]], shape: WAFER, holes: [hole(i)], h, color, smooth: true, layer });
  w.decal(at, u, v, () => w.g.type(String(CODE.right[i]), [0, -(HOLE.top(i) + 48) / 2], 15, { anchor: "middle", base: "middle", weight: 600, fill: shade(color, -0.5) }), { layer: layer + 0.1 });
}

const HEAD = range(49, (j) => { const a = lerp(0.45, TAU - 0.45, j / 48), f = (v) => Math.sign(v) * Math.abs(v) ** 0.74; return [-61 + 44 * f(Math.cos(a)), 3 + 42 * f(Math.sin(a))]; }), EYE = range(28, (j) => [-89 + 8.5 * Math.cos((j / 28) * TAU), -3 + 8.5 * Math.sin((j / 28) * TAU)]);
const low = (k) => LOW + Math.max(0, k - BLADE + 7) * 0.6;
/** The key, or the piece of it between two distances from its shoulder. */
export function key(w, look, { cuts = RIGHT, out = 0, aside = 0, turn = 0, from = -200, to = BLADE, layer = 0 }) {
  const a = Math.max(from, 0), b = Math.min(to, BLADE), head = from < 0, g = w.g; if (b <= a && !head) return;
  const n = Math.max(2, Math.ceil((b - a) / 1.6)), blade = b > a ? [...range(n + 1, (j) => { const k = lerp(a, b, j / n); return [k, edge(k, cuts)]; }), [b, low(b)], ...(a < BLADE - 7 && b > BLADE - 7 ? [[BLADE - 7, LOW]] : []), [a, low(a)]] : [];
  const pts = head ? [...HEAD, [0, -19], ...[...blade].reverse(), [0, 25]] : blade, t = rad(turn), [y, z] = spin(-4.5, 0, t);
  w.extrude({ at: [-out, y + aside, z], turn: [["x", turn]], axis: "y", shape: pts.map(([k, h]) => [k, -h]), holes: head ? [EYE] : [], h: 9, color: look.steel, side: shade(look.steel, -0.04), smooth: true, layer });
  const s = w.faces([0, -Math.cos(t), -Math.sin(t)]) ? 1 : -1, [fy, fz] = spin(-4.55 * s, 0, t), [vy, vz] = spin(0, -1, t), e = Math.min(b, BLADE - 14);
  w.decal([-out, fy + aside, fz], [s, 0, 0], [0, vy, vz], () => {
    if (e > a + 1) { const p = [a + (a ? 0 : 3), e].map((k) => k * s), dark = shade(look.steel, -0.24); g.poly([[p[0], 5], [p[1], 5], [p[1], 10], [p[0], 10]], { fill: dark }).line([[p[0], 5], [p[1], 5]], { stroke: shade(look.steel, -0.55), width: 0.9 }).line([[p[0], 10], [p[1], 10]], { stroke: shade(look.steel, 0.6), width: 1 }); }
    if (head) { g.line([...HEAD, HEAD[0]].map(([k, h]) => [(-61 + (k + 61) * 0.9) * s, -(3 + (h - 3) * 0.9)]), { stroke: shade(look.steel, 0.6), width: 1, alpha: 0.9 }); g.type((cuts === WRONG ? CODE.wrong : CODE.right).join(""), [-49 * s, -3], 15, { anchor: "middle", base: "middle", weight: 600, track: 1, fill: shade(look.steel, -0.55) }); }
  }, { layer: layer + 0.1 });
}

const KEYHOLE = [[-6, -TOP - 2], [6, -TOP - 2], [6, -LOW + 2], [-6, -LOW + 2]];
/** A ring of the iron body with its front face at x: a round bore with a groove above and a groove below. Gives back the outline of the bore on the page. */
export function ring(g, look, view, { x, y = 0, z = 0, h = SLICE }) {
  const at = [x, y, z]; let p;
  show(g, view, (w) => { p = w.p; w.extrude({ at, axis: "x", shape: round(BODY, 150), holes: [BORE], h, color: look.iron, smooth: true }); });
  show(g, view, (w) => w.decal(at, ...plane(0), () => g.line(IRON, { stroke: shade(look.iron, 0.42), width: 0.9, alpha: 0.6 })));
  return BORE.map(([a, b]) => p([x, y + b, z - a]));
}
/** The plug cut open at a wafer: its slot, its spring, the wafer itself, and the end of a cut key if there is one in the hole. lean: a loose wafer can lean less than its plug. twist: a red band for a gentle push. */
export function cutFace(g, look, view, i, { x, y = 0, z = 0, turn = 0, lean = turn, lift = REST, slot = SLOT, bare = false, steel = null, twist = 0 }) {
  const at = [x, y, z], [u, v] = plane(rad(turn));
  show(g, view, (w) => {
    const n = [-1, 0, 0], br = w.tone(n, look.bronze), pit = shade(look.bronze, -0.62), arc = (s) => range(9, (j) => { const a = s * lerp(-slot, slot, j / 8); return [a, -s * Math.sqrt(R * R - a * a)]; });
    w.decal(at, u, v, () => {
      g.line(BRONZE, { stroke: shade(br, -0.42), width: 0.9, alpha: 0.6 });
      g.poly([...arc(1), ...arc(-1)], { fill: pit, stroke: look.edge, width: 1 }).rect(slot - 0.4, -POCKET.z1, HALF + EAR.wide + 1.6 - slot, POCKET.z1 - POCKET.z0, { fill: pit, stroke: look.edge, width: 1 }).poly(KEYHOLE, { fill: shade(look.bronze, -0.85) });
      g.spring([HALF + EAR.wide / 2 + 0.4, -POCKET.z1 + 0.6], [HALF + EAR.wide / 2 + 0.4, -(EAR.z1 + lift) - 0.6], { turns: 6, r: 3.1, color: look.steel, thick: 1.5 });
      g.circle([0, 0], R, { stroke: look.edge, width: 1.1 });
    }, { layer: 1 });
    if (twist > 0.05) w.decal(at, ...plane(0), () => g.with({ scale: 0.2 }, () => push(g, look, { at: [0, 0], r: 200, a0: -3 + rad(turn), a1: -2.12 + rad(turn), width: 30 * twist })), { layer: 1.5 });
    if (!bare) wafer(w, look, i, { x: x - 3, y, z, lift, turn: lean, h: 3, layer: 2 });
    if (steel) w.decal([x - 3.1, y, z], u, v, () => { const c = w.tone(n, look.steel), top = -steel.top; g.rect(-4.5, top, 9, -LOW - top, { fill: c, stroke: look.edge, width: 1.1 }).line(range(12, (j) => { const b = top + 2 + j * 3.2, q = [[-4.5, b + 4.5], [4.5, b - 4.5]].map(([a, h]) => [a, clamp(h, top, -LOW)]); return q; }).filter((q) => q[0][1] - q[1][1] > 8), { stroke: shade(c, -0.4), width: 0.8, alpha: 0.7 }); }, { layer: 3 });
  });
}
/** One slice of the lock: the iron ring, the bronze plug, and a wafer in its slot with its spring. */
export function slice(g, look, view, i, { x, y = 0, z = 0, h = SLICE, ...o }) {
  g.with({ clip: ring(g, look, view, { x, y, z, h }) }, () => show(g, view, (w) => w.extrude({ at: [x, y, z], axis: "x", shape: round(R), h, color: look.bronze, smooth: true })));
  cutFace(g, look, view, i, { x, y, z, ...o });
}
/** The front of the lock: an iron collar with the plug's round face in it. x: where the iron body begins behind the collar. */
export function front(g, look, view, { x, y = 0, z = 0, h = 26, turn = 0 }) {
  show(g, view, (w) => {
    if (h > 0) w.cylinder({ axis: "x", at: [x, y, z], r: BODY, h, color: look.iron, layer: 0 });
    w.cylinder({ axis: "x", at: [x - 10, y, z], r: 106, h: 10, color: look.iron, layer: 1 });
    w.decal([x - 10, y, z], ...plane(0), () => { const c = w.tone([-1, 0, 0], look.iron); g.circle([0, 0], 100, { stroke: shade(c, 0.5), width: 1.1 }).circle([0, 0], 59, { fill: shade(look.iron, -0.7) }); g.type(CODE.right.join(""), [0, 80], 17, { anchor: "middle", base: "middle", weight: 600, track: 2, fill: shade(look.iron, 0.75) }); }, { layer: 2 });
    face(w, look, { x: x - 14, y, z, turn, layer: 3 });
  });
}
/** The round front face of the plug, with its keyhole. */
function face(w, look, { x, y = 0, z = 0, turn = 0, layer = 0 }) {
  const g = w.g; w.cylinder({ axis: "x", at: [x, y, z], r: 56, h: 7, color: look.bronze, layer });
  w.decal([x, y, z], ...plane(rad(turn)), () => { const c = w.tone([-1, 0, 0], look.bronze); g.circle([0, 0], 50, { stroke: shade(c, 0.5), width: 1.1 }).circle([0, 0], 48.6, { stroke: shade(c, -0.4), width: 0.9 }).poly(KEYHOLE, { fill: shade(look.bronze, -0.78), stroke: look.edge, width: 1 }); }, { layer: layer + 0.1 });
}
export const back = (g, look, view, x, y = 0, z = 0) => show(g, view, (w) => w.cylinder({ axis: "x", at: [x, y, z], r: BODY, h: 24, color: look.iron }));

/** The plug with its five wafers in their slots, or the piece of it between two places. lifts: how far each stands from level. x: how far it has slid along its axis. z: its height, for when it comes up from below. */
export function plug(g, look, view, { x = 0, z = 0, turn = 0, lean = turn, slot = SLOT, lifts, from = 0, to = LEN }) {
  const t = rad(turn), l = rad(lean), wide = Math.asin(slot / R), pale = Math.asin(HALF / R), on = (k, a) => [x + k, -R * Math.sin(a), z + R * Math.cos(a)], D = lifts.map((d) => d - z), I = N.filter((i) => X(i) > from && X(i) < to), at = (i) => ({ x: x + X(i) - THICK / 2, lift: lifts[i], turn: lean });
  const flush = I.every((i) => Math.abs(D[i]) < 0.5); if (!flush) show(g, view, (w) => I.forEach((i) => wafer(w, look, i, { ...at(i), layer: 5 - i })));
  show(g, view, (w) => {
    const a0 = Math.max(7, from); w.cylinder({ axis: "x", at: [x + a0, 0, z], r: R, h: to - a0, color: look.bronze, gloss: 0.18, n: 108, layer: 0 });
    w.paint([0, 0, 0], () => { for (const side of [Math.PI, 0]) for (const i of I) {
      const d = side ? -D[i] : D[i], arc = (mid, wd) => range(15, (j) => mid + side + lerp(-wd, wd, j / 14)).filter((a) => w.faces([0, -Math.sin(a), Math.cos(a)])), strip = (as, r) => [...as.map((a) => on(X(i) - r, a)), ...[...as].reverse().map((a) => on(X(i) + r, a))].map(w.p), as = arc(t, wide), bs = arc(l, pale); if (as.length < 2) continue;
      const m = as[as.length >> 1], c = mix(w.tone([0, -Math.sin(m), Math.cos(m)], look.cream), look.cream, 0.5);
      g.poly(strip(as, 3.6), { fill: shade(look.bronze, -0.74), stroke: look.edge, width: 1 }); if (Math.abs(d) < 7 && bs.length > 1) g.poly(strip(bs, THICK / 2), { fill: mix(c, shade(look.bronze, -0.6), clamp(-d / 7)), stroke: look.edge, width: 0.8 });
    } }, { layer: 1 });
    if (!from) face(w, look, { x, z, turn, layer: 2 });
  });
  if (flush) return;
  // what sticks out above the plug
  const p = space(g, view).p, up = spin(0, 700, l), far = ([a, b, c]) => [a + THICK, b, c], high = ([a, b, c]) => [a, b + up[0], c + up[1]];
  for (const i of [...I].reverse()) if (D[i] > 0.5) { const rim = range(9, (j) => on(X(i) - THICK / 2, l + lerp(pale, -pale, j / 8))), last = rim.at(-1); g.with({ clip: [...rim, high(last), high(far(rim[0])), far(rim[0])].map(p) }, () => show(g, view, (w) => wafer(w, look, i, at(i)))); }
}

/** The strip of sheet metal that wafers are punched from. y: how far it has been fed along. Holes for the key are cut first, then the wafers. */
export const PITCH = 58, ROW = (i) => (2 - i) * PITCH, ABOVE = 130;
export function sheet(w, look, { x, y }) {
  const at = (j) => ROW(j), shift = (list, j, i) => list.map(([a, b]) => [a - ABOVE, b + at(j)]), of = (j) => ((j % 5) + 5) % 5;
  const holes = [...range(13, (j) => j - 8).map((j) => shift(WAFER, j)), ...range(8, (j) => j + 5).map((j) => shift(hole(of(j * 3 + 1)), j)), ...range(23, (j) => (j - 11) * PITCH - PITCH / 2).flatMap((b) => [-ABOVE - 62, -ABOVE + 62].map((a) => range(16, (q) => [a + 4 * Math.cos((q / 16) * TAU), b + 4 * Math.sin((q / 16) * TAU)])))];
  w.extrude({ at: [x, y, 0], axis: "x", shape: [[-ABOVE - 74, -760], [-ABOVE + 74, -760], [-ABOVE + 74, 760], [-ABOVE - 74, 760]], holes, h: THICK, color: look.cream, layer: 0 });
}

/** A wooden desk drawer, big, with the lock in its front board. x: how far it has been pulled away from the lock. */
export function drawer(g, look, view, x) {
  const W = 760, D = 1150, z0 = -440, z1 = 190, wood = look.wood, side = shade(wood, 0.12), box = (w, x0, x1, y0, y1, a, b, o) => w.box({ at: [x + (x0 + x1) / 2, (y0 + y1) / 2, a], size: [x1 - x0, y1 - y0, b - a], ...o });
  show(g, view, (w) => {
    w.decal([x, 0, z0], [1, 0, 0], [0, 1, 0], () => g.poly([[20, -W], [130, -W - 150], [D + 90, -W - 150], [D + 90, 200], [D, W - 30], [46, 0]], { fill: look.shadow, alpha: 0.32 }), { layer: -1 });
    box(w, 40, D, -W + 30, W - 30, z0 + 40, z0 + 56, { color: side, layer: 0 }); box(w, D - 34, D, -W + 30, W - 30, z0 + 20, z1 - 50, { color: side, layer: 1 }); box(w, 40, D, W - 64, W - 30, z0 + 20, z1 - 50, { color: side, layer: 1 });
    [[640, 330, 14, 400, 260], [760, -120, -18, 440, 280]].forEach(([px, py, a, l, b], q) => { const at = [x + px, py, z0 + 58 + q * 8]; w.box({ at, size: [b, l, 6], turn: [["z", a]], color: look.cream, layer: 2 + q }); const c = Math.cos(rad(a)), s = Math.sin(rad(a)); w.decal([at[0], at[1], at[2] + 6.2], [c, s, 0], [-s, c, 0], () => g.line([[[-b / 2, -l / 2], [b * 0.12, 0], [-b / 2, l / 2]]], { stroke: shade(look.cream, -0.4), width: 1 }), { layer: 2.1 + q }); });
    box(w, 40, D, -W + 30, -W + 64, z0 + 20, z1 - 50, { color: side, layer: 5 });
    box(w, 0, 46, -W, W, z0, z1, { color: wood, layer: 6 });
    w.decal([x - 0.3, 0, 0], ...plane(0), () => {
      const c = w.tone([-1, 0, 0], wood); for (let i = 0; i < 17; i++) { const h = -z1 + 22 + i * 36 + hash(i, 3) * 16; g.line(range(41, (j) => { const a = lerp(-W + 8, W - 8, j / 40); return [a, h + 9 * Math.sin(a / 210 + i * 0.7) + 5 * Math.sin(a / 83 + i)]; }), { stroke: shade(c, i % 3 ? -0.24 : -0.36), width: i % 3 ? 0.8 : 1.2, alpha: 0.75 }); }
      g.circle([0, 0], BODY + 3, { fill: shade(wood, -0.72), stroke: look.edge, width: 1 });
    }, { layer: 7 });
    for (const y of [-150, 150]) w.cylinder({ axis: "x", at: [x - 12, y, -250], r: 34, h: 12, color: look.iron, layer: 8 });
    w.tube({ points: range(25, (j) => { const a = (j / 24) * Math.PI; return [x - 26 - 34 * Math.sin(a) ** 0.6, 150 * Math.cos(a), -250 - 58 * Math.sin(a) ** 0.5]; }), r: 13, color: look.iron, layer: 9 });
  });
}
