// Objects shared by the Wheels drawings.
//
// SCALE. 1 unit is 1 millimeter, everywhere. A car wheel stands 620 high, a bicycle wheel 680. Two drawings side by side are always to scale.
// SPACE. space(g, { ...VIEW }): x is forward, y is to the left, z is up, the road is z = 0. The car and the bicycle drive toward +x.
//        Axles, shafts and gears run along y, so `at` is the middle of the thing and its axis is [0, 1, 0] unless you pass another.
// ANGLES are radians. 0 points up and a positive turn rolls forward, for every wheel, shaft, gear, disc and crank here. Rolling d millimeters turns a car wheel d / KIND.car.roll and a bicycle wheel d / KIND.bike.roll.
// RED (look.mark) is a painted mark on something that turns, or the print it leaves on the road. Nothing else is red. One mark per object: `turn` is where it is.
// LAYERS. Every part sorts itself: near(w, point). Two things that share the same y (a strut above a shaft, a tube beside a wheel) need a hand: pass `layer`. A part stays within 0.6 of its layer, a whole bicycle within 6.
//
// START. const w = space(g, VIEW); wheelShadow(w, look, { at: [0, 0, 301] }); wheel(w, look, { at: [0, 0, 301], turn, ground: 0 }); w.done();
//        What stands outside the page still costs time to draw, so leave it out when a close-up does not show it.
//
//   1. Numbers only    VIEW KIND CAR ENGINE BRAKE BIKE STEER LINK BUMP, train mesh cylinderAt pistonAt valveLift ackermann knuckle bikeAt spokesOf hill rise, basis spot near
//   2. Turned metal    turned loft slab cog bevel shaft bar coil ringFace             what everything below is made of
//   3. On the road     wheel wheelShadow print handprint bump glass strut suspension
//   4. The drive       gearbox clutch differential halfShaft, and flat on the page: sprocket sprocketR sprocketShape chain chainPath chainPins seat
//   5. The engine      engine piston conrod throwOf
//   6. The brake       brake
//   7. Whole things    steering carBody bike
import { TAU, add, clamp, dist, gear as gearOutline, lerp, mesh as fit, mod, perp, polar, rad, range, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { add3, mid3, unit3 } from "../../engine/solid.mjs";

/** The turn a gear needs so that its teeth fit between its neighbor's. turnA, teethA: the gear you know. teethB: the one you want. dir: where B stands seen from A, as an angle (0 is above, positive is toward the front). */
export const mesh = (turnA, teethA, teethB, dir) => fit(turnA, teethA, teethB, dir);

/** The usual view: from ahead and to the right of the car, a little above. The left front wheel is the far one, shows us its inner face, and rolls toward the lower right. */
export const VIEW = { yaw: -38, pitch: 20 };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], Y = [0, 1, 0];
/** How near a point is to the reader, as a layer number. It goes by y first: things on shafts that run along y are never in front of what stands at a nearer y, whatever the view. x and z only break ties. */
export const near = (w, p) => -w.depth([0, p[1], 0]) - 0.002 * w.depth(p);
/** The directions of a wheel plane: A along the axle, U points up (angle 0), V points forward (angle 90 degrees). ref: another direction for angle 0. */
export function basis(axis = Y, ref) { const A = unit3(axis), up = ref ?? (Math.abs(A[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1]), U = unit3(add3(up, A, -dot3(up, A))); return { A, U, V: cross(A, U) }; }
/** A point on a wheel: radius r, angle a, and `along` the axle from its middle. Use it for grips and labels. */
export const spot = (at, r, a, along = 0, axis = Y) => { const { A, U, V } = basis(axis), c = Math.cos(a) * r, s = Math.sin(a) * r; return [0, 1, 2].map((k) => at[k] + U[k] * c + V[k] * s + A[k] * along); };

// ---- 2. Turned metal
/** Anything round: profile is [[radius, along], ...] from the low end of the axis to the high end. Going back down draws the inside of a hollow thing.
 *  Start or end at radius 0 to close it. colors: one per band (or color for all). mark: { turn, half, bands, color } paints a red patch across some bands.
 *  ticks: [{ n, turn, bands, color, width, alpha, lean }] are lines across a band, such as tread or splines. warp(point, r) bends the shape. */
export function turned(w, o) {
  const { at, axis = Y, profile, color, colors, gloss = 0.3, layer = near(w, at), mark, ticks = [], edge = w.g.look.edge, width = 1.1, warp, crease = 0.8, only } = o, { g } = w;
  const { A, U, V } = basis(axis), ea = dot3(A, w.eye), eu = dot3(U, w.eye), ev = dot3(V, w.eye), M = Math.hypot(eu, ev), to = Math.atan2(ev, eu), lit = Math.atan2(dot3(V, w.light), dot3(U, w.light));
  const pt = (r, th, a) => { const c = Math.cos(th) * r, s = Math.sin(th) * r, q = [at[0] + U[0] * c + V[0] * s + A[0] * a, at[1] + U[1] * c + V[1] * s + A[1] * a, at[2] + U[2] * c + V[2] * s + A[2] * a]; return w.p(warp ? warp(q, r, a) : q); };
  const seen = (nr, na) => { // the part of the circle whose surface faces us
    if (Math.abs(nr) * M < 1e-6) return na * ea > 0 ? [0, TAU, true] : null;
    const c = (-na * ea) / (nr * M); if (nr > 0) return c >= 1 ? null : c <= -1 ? [0, TAU, true] : [to - Math.acos(c), to + Math.acos(c)]; return c <= -1 ? null : c >= 1 ? [0, TAU, true] : [to + Math.acos(c), to + TAU - Math.acos(c)];
  };
  const bands = profile.slice(1).map(([r1, a1], i) => { const [r0, a0] = profile[i], l = Math.hypot(a1 - a0, r1 - r0) || 1, nr = (a1 - a0) / l, na = (r0 - r1) / l; return { i, r0, a0, r1, a1, nr, na, thin: l / g.px < 0.55, see: seen(nr, na), c: colors?.[i] ?? color }; });
  const bend = (i) => { const a = bands[i - 1], b = bands[i]; return !a || !b ? (profile[i][0] > 0.01 ? 2 : 0) : a.nr * b.nr + a.na * b.na < crease ? 1 : 0; };
  const arc = (r, a, t0, t1) => { const n = clamp(Math.ceil((Math.sqrt(r / g.px) * 5 * (t1 - t0)) / TAU), 3, 140); return range(n + 1, (k) => pt(r, lerp(t0, t1, k / n), a)); };
  const piece = (b, t0, t1) => [...arc(b.r0, b.a0, t0, t1), ...arc(b.r1, b.a1, t0, t1).reverse()];
  const tone = (b, th) => { const c = Math.cos(th) * b.nr, s = Math.sin(th) * b.nr; return w.tone([U[0] * c + V[0] * s + A[0] * b.na, U[1] * c + V[1] * s + A[1] * b.na, U[2] * c + V[2] * s + A[2] * b.na], b.c, gloss); };
  const paint = (b) => { // the exact shading, as one gradient across the page
    const rm = (b.r0 + b.r1) / 2, am = (b.a0 + b.a1) / 2; if (Math.abs(b.nr) < 0.02) return tone(b, 0); if (Math.max(b.r0, b.r1) / g.px < 5) return tone(b, (b.see[0] + b.see[1]) / 2);
    const across = !b.see[2] && Math.abs(b.nr) > 0.45, n = across ? perp(unit(sub(pt(rm, 0, am + 10), pt(rm, 0, am)))) : perp(unit(sub(pt(rm, lit + 1.5708, am), pt(rm, lit - 1.5708, am))));
    const stops = range(9, (k) => { const th = across ? lerp(b.see[0], b.see[1], k / 8) : lit + (k / 8) * Math.PI, q = pt(rm, th, am); return [q[0] * n[0] + q[1] * n[1], tone(b, th)]; }), lo = Math.min(...stops.map((q) => q[0])), hi = Math.max(...stops.map((q) => q[0])); if (!(hi - lo > 1e-3)) return stops[4][1];
    const m = pt(0, 0, am), k = m[0] * n[0] + m[1] * n[1]; return g.linear(add(m, n, lo - k), add(m, n, hi - k), stops.map(([v, c]) => [(v - lo) / (hi - lo), c]).sort((p, q) => p[0] - q[0]));
  };
  const cut = ([a, b], t0, t1) => { for (let k = -3; k <= 3; k++) { const lo = Math.max(a, t0 + k * TAU), hi = Math.min(b, t1 + k * TAU); if (hi - lo > 1e-3) return [lo, hi]; } return null; };
  w.paint(at, () => g.with({ alpha: o.alpha }, () => {
    const dir = ea >= 0 ? 1 : -1, list = bands.filter((b) => b.see && !b.thin && (!only || only(b.i))).sort((p, q) => (p.nr < -0.3 ? 0 : 1) - (q.nr < -0.3 ? 0 : 1) || dir * (p.a0 + p.a1 - q.a0 - q.a1));
    for (const b of list) {
      const f = paint(b), [t0, t1, all] = b.see; if (all && b.r0 > 0.01 && b.r1 > 0.01) g.poly([arc(b.r0, b.a0, t0, t1), arc(b.r1, b.a1, t0, t1)], { fill: f, stroke: f, width: 0.6, rule: "evenodd" }); else g.poly(piece(b, t0, t1), { fill: f, stroke: f, width: 0.6 });
      if (mark && (!mark.bands || mark.bands.includes(b.i))) { const half = mark.half ?? 0.24; for (const m of [].concat(mark.turn)) { const z = cut(b.see, mod(m, TAU) - half, mod(m, TAU) + half); if (z) { const red = mark.color ?? w.g.look.mark, c = mix(tone({ ...b, c: red }, (z[0] + z[1]) / 2), red, 0.4); g.poly(piece(b, ...z), { fill: c, stroke: c, width: 0.5 }); } } }
      for (const t of ticks) if (t.bands.includes(b.i) && (TAU * Math.max(b.r0, b.r1)) / t.n / g.px > (t.min ?? 3)) { const ls = []; for (let k = 0; k < t.n; k++) { const th = mod((k / t.n) * TAU + t.turn - t0, TAU) + t0; if (th > t1) continue; const u0 = t.from ?? 0, u1 = t.to ?? 1, le = t.lean ?? 0; ls.push([pt(lerp(b.r0, b.r1, u0), th, lerp(b.a0, b.a1, u0)), pt(lerp(b.r0, b.r1, u1), th + le, lerp(b.a0, b.a1, u1))]); } g.line(ls, { stroke: t.color ?? edge, width: t.width ?? 0.9, thick: t.thick, alpha: t.alpha ?? 0.7, cap: "butt" }); }
      if (edge) { const heavy = [], fine = []; for (const [i, r, a] of [[b.i, b.r0, b.a0], [b.i + 1, b.r1, b.a1]]) if (r > 0.01) { const k = bend(i); if (k) (k > 1 ? heavy : fine).push(arc(r, a, t0, t1)); } if (b.nr > 0) for (const [i, r, a, o] of [[b.i, b.r0, b.a0, bands[b.i - 1]], [b.i + 1, b.r1, b.a1, bands[b.i + 1]]]) if (o && !bend(i) && r > 0.01) { const h = (t1 - t0) / 2, k = o.see ? (o.see[1] - o.see[0]) / 2 : 0; if (h - k > 1e-3) heavy.push(arc(r, a, to + k, to + h), arc(r, a, to - h, to - k)); } if (!all && b.nr > 0) heavy.push([pt(b.r0, t0, b.a0), pt(b.r1, t0, b.a1)], [pt(b.r0, t1, b.a0), pt(b.r1, t1, b.a1)]); g.line(heavy, { stroke: edge, width }).line(fine, { stroke: edge, width: width * 0.85 }); }
    }
  }), { layer });
  return w;
}

/** A solid between two outlines with the same number of 3D points, listed counterclockwise as seen from the b end. paintOf(i) can color single walls. holes: more outlines, cut into the end that shows. */
export function loft(w, { a, b, color, layer, gloss = 0.15, holes = [], cap, paintOf, capPaint, edge = w.g.look.edge, width = 1.1, lines = true, alpha: al }) {
  const N = a.length, ma = mid3(a), mb = mid3(b), dir = unit3(sub3(mb, ma)), front = dot3(dir, w.eye) > 0, { g } = w, walls = [], vis = [];
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, n = cross(sub3(a[j], a[i]), sub3(b[i], a[i])); vis.push(dot3(n, w.eye) > 1e-9 && len3(n) > 1e-9 ? unit3(n) : null); }
  for (let i = 0; i < N; i++) if (vis[i]) { const j = (i + 1) % N, q = [a[i], a[j], b[j], b[i]]; walls.push({ i, q: q.map(w.p), n: vis[i], d: w.depth(mid3(q)) }); }
  walls.sort((p, q) => q.d - p.d);
  return w.paint(mid3([ma, mb]), () => g.with({ alpha: al }, () => {
    const pa = a.map(w.p), pb = b.map(w.p), rim = front ? pb : pa;
    if (edge) g.poly(front ? pa : pb, { stroke: edge, width });
    for (const m of walls) { const own = paintOf?.(m.i), c = own ? mix(w.tone(m.n, own, gloss), own, 0.4) : w.tone(m.n, color, gloss), before = vis[(m.i + N - 1) % N], after = vis[(m.i + 1) % N], out = edge ? [front ? [m.q[0], m.q[1]] : [m.q[3], m.q[2]]] : [];
      if (edge && lines) { if (!before || dot3(before, m.n) < 0.86) out.push([m.q[0], m.q[3]]); if (!after || dot3(after, m.n) < 0.86) out.push([m.q[1], m.q[2]]); }
      g.poly(m.q, out.length > 2 ? { fill: c } : { fill: c, stroke: c, width: 0.6 }); if (edge) g.line(out, { stroke: edge, width: width * 0.9 }); }
    if (cap !== null) { const cut = holes.map((h) => h.map(w.p)), c = cap ?? w.tone(front ? dir : dir.map((v) => -v), color, gloss); g.poly([rim, ...cut], { fill: c, rule: "evenodd" }); capPaint?.(rim, front); if (edge) g.line([[...rim, rim[0]], ...cut.map((r) => [...r, r[0]])], { stroke: edge, width }); }
  }), { layer: layer ?? near(w, mid3([ma, mb])) });
}
/** A flat outline [[x, y], ...] pushed h along its normal. at: where [0, 0] lands. u, v: the directions of its x and y. It grows toward u x v. */
export function slab(w, { at, u, v, shape, h, holes = [], ...o }) { const n = cross(u, v); if (h < 0) { at = add3(at, n, h); h = -h; } const put = (k) => (q) => [0, 1, 2].map((i) => at[i] + u[i] * q[0] + v[i] * q[1] + n[i] * k), area = shape.reduce((s, p, i) => { const q = shape[(i + 1) % shape.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), r = area < 0 ? [...shape].reverse() : shape; const top = dot3(n, w.eye) > 0; return loft(w, { a: r.map(put(0)), b: r.map(put(h)), holes: holes.map((x) => x.map(put(top ? h : 0))), ...o }); }

const thin = (pts, small) => (small ? pts.filter((_, i) => [0, 2, 4, 5, 7, 9].includes(i % 10)) : pts);
/** A gear. module is its tooth size: two gears mesh when they share a module and stand (teeth + teeth) * module / 2 apart. helix: 1 or -1 slants the teeth (a pair needs one of each). The marked tooth is at `turn`. Get a neighbor's turn from mesh(). */
export function cog(w, look, { at, axis = Y, teeth, module = 2.5, face = 18, turn = 0, helix = 0, bore = 10, color = look.steel, mark = true, web = 0.8, holes = 0, layer, edge }) {
  if (module / w.g.px < 0.75) { const R = (teeth * module) / 2 + module * 0.3, f = face / 2; return turned(w, { at, axis, profile: [[0, -f], [R, -f], [R, f], [0, f]], color, gloss: 0.15, layer, edge: edge ?? w.g.look.edge, width: 0.8, mark: mark && { turn, half: Math.PI / teeth, bands: [0, 1, 2] }, ticks: [{ n: teeth, turn, bands: [1], width: 0.7, alpha: 0.6, min: 1.4 }] }); }
  const { A, U, V } = basis(axis), r = (teeth * module) / 2, tw = (helix * face * 0.36) / r / 2, small = module / w.g.px < 2.4, per = small ? 6 : 10, put = (k, ph) => ([x, y]) => { const c = Math.cos(ph), s = Math.sin(ph), X = x * c - y * s, Yy = x * s + y * c; return [0, 1, 2].map((i) => at[i] + U[i] * X + V[i] * Yy + A[i] * k); };
  const flat = thin(gearOutline(teeth, module, {}), small), front = dot3(A, w.eye) > 0 ? 1 : -1, z = (front * face) / 2, ph = turn + front * tw, L = layer ?? near(w, at), { g } = w, tone = w.tone(A.map((v) => v * front), color, 0.15);
  const circle = (q, n = 44) => range(n, (i) => put(z, 0)(polar(q, (i / n) * TAU))), hole = holes ? range(holes, (k) => range(22, (i) => put(z, ph)(add(polar(r * 0.57, ((k + 0.5) / holes) * TAU), polar(r * 0.17, (i / 22) * TAU))))) : [];
  loft(w, { a: flat.map(put(-face / 2, turn - tw)), b: flat.map(put(face / 2, turn + tw)), color, layer: L, edge, holes: [circle(bore), ...hole], paintOf: (i) => (mark && i < per - 1 ? look.mark : undefined), width: 1,
    capPaint: (rim) => { if (web && r / g.px > 12) { const o = circle(r * web - module).map(w.p), i = circle(Math.max(bore * 1.7, r * 0.3)).map(w.p); g.poly([o, i, ...hole.map((h) => h.map(w.p))], { fill: shade(tone, -0.1), rule: "evenodd" }).line([[...o, o[0]], [...i, i[0]]], { stroke: shade(tone, -0.45), width: 0.8 }); } if (mark) g.poly([...rim.slice(0, per), w.p(put(z, ph)([r * 0.86 - module, 0]))], { fill: look.mark }); } });
  return w;
}
/** A bevel gear. at is the point where its axis crosses its partner's axis. axis points from there out to its back. partner is the partner's number of teeth, which sets the slope. */
export function bevel(w, look, { at, axis = Y, teeth, partner, module = 3.6, face = 0.36, turn = 0, bore = 8, color = look.steel, mark = false, layer, ref }) {
  const { A, U, V } = basis(axis, ref), h = (partner * module) / 2, small = module / w.g.px < 2, per = small ? 6 : 10, flat = thin(gearOutline(teeth, module, { phase: turn, addendum: 0.85 }), small), put = (k) => ([x, y]) => [0, 1, 2].map((i) => at[i] + (U[i] * x + V[i] * y + A[i] * h) * k);
  const back = dot3(A, w.eye) > 0, k0 = 1 - face, L = layer ?? near(w, add3(at, A, h * 0.8)), hole = range(24, (i) => polar(back ? bore : bore / k0, (i / 24) * TAU)).map(put(back ? 1 : k0));
  return loft(w, { a: flat.map(put(k0)), b: flat.map(put(1)), color, layer: L, holes: [hole], width: 1, paintOf: (i) => (mark && i < per - 1 ? look.mark : undefined) });
}
/** A round bar. from is its low end, to its high end (along +y for shafts, so its turn agrees with the wheels). mark paints a stripe along it. splines: a number of grooves. */
export function shaft(w, look, { from, to, r = 11, turn = 0, color = look.steel, mark = true, splines = 0, layer, stripe = [0.12, 0.88] }) {
  const d = sub3(to, from), l = len3(d), at = from, axis = d, prof = [[0, 0], [r * 0.86, 0], [r, r * 0.14], [r, l * stripe[0]], [r, l * stripe[1]], [r, l - r * 0.14], [r * 0.86, l], [0, l]];
  return turned(w, { at, axis, profile: prof, color, gloss: 0.45, layer: layer ?? near(w, mid3([from, to])), mark: mark && { turn, half: 0.36, bands: [3] }, ticks: splines ? [{ n: splines, turn, bands: [2, 3, 4], alpha: 0.6 }] : [] });
}
/** A long shaft along y that passes through gears. at: a point on it. cuts: y of its two ends and of everything mounted on it, so each piece sorts between its neighbors. */
function rod(w, look, { at, cuts, r, turn, splines = 0, layer = (y) => near(w, [at[0], y, at[2]]), mark }) {
  const c = [...cuts].sort((a, b) => a - b), n = c.length - 2;
  c.slice(1).forEach((y1, i) => { const y0 = c[i]; if (y1 - y0 < 1) return; turned(w, { at: [at[0], y0, at[2]], profile: [...(i ? [] : [[0, 0]]), [r, 0], [r, y1 - y0], ...(i < n ? [] : [[0, y1 - y0]])], color: look.steel, gloss: 0.45, layer: layer((y0 + y1) / 2), mark: mark && { turn, half: 0.36, bands: [i ? 0 : 1] }, ticks: splines ? [{ n: splines, turn, bands: [i ? 0 : 1], alpha: 0.6 }] : [] }); });
  return w;
}
/** A plain rod between two points: arms, links, frame tubes. balls: a color, adds a ball joint of that color at each end. */
export function bar(w, { from, to, r = 8, color, layer, gloss = 0.25, balls }) {
  const l = len3(sub3(to, from)), L = layer ?? near(w, mid3([from, to])); if (l < 1e-3) return w;
  turned(w, { at: from, axis: sub3(to, from), profile: [[0, 0], [r, 0], [r, l], [0, l]], color, gloss, layer: L });
  if (balls) for (const p of [from, to]) w.sphere({ at: p, r: r * 1.7, color: balls, layer: L + 0.05 });
  return w;
}
/** A coil spring around the line from `from` to `to`. thick: the wire. The far half of each turn is painted 0.25 below the layer, the near half 0.25 above, so a rod drawn on the layer runs through it. */
export function coil(w, look, { from, to, r = 58, turns = 6, thick = 12, color = look.brass, layer }) {
  const { A, U, V } = basis(sub3(to, from)), l = len3(sub3(to, from)), L = layer ?? near(w, mid3([from, to])), { g } = w, n = Math.round(turns * clamp(Math.sqrt(r / g.px) * 5, 10, 28)), flat = 0.75, at = (i) => { const q = i / n, tq = q * turns, rise = clamp((tq - flat) / (turns - 2 * flat)), a = tq * TAU, z = lerp(thick * 0.5, l - thick * 0.5, rise * 0.94 + q * 0.06); return [0, 1, 2].map((k) => from[k] + (U[k] * Math.cos(a) + V[k] * Math.sin(a)) * r + A[k] * z); };
  const runs = [[], []]; let cur = null; for (let i = 0; i <= n; i++) { const p = at(i), a = (i / n) * turns * TAU, f = dot3(U, w.eye) * Math.cos(a) + dot3(V, w.eye) * Math.sin(a) > 0 ? 1 : 0; if (!cur || cur.f !== f) { const last = cur?.p.at(-1); cur = { f, p: last ? [last] : [] }; runs[f].push(cur); } cur.p.push(w.p(p)); }
  for (const f of [0, 1]) w.paint(mid3([from, to]), () => { for (const q of runs[f]) if (q.p.length > 1) { g.line(q.p, { stroke: look.edge, thick: thick + 2.2 * g.px, cap: "round" }).line(q.p, { stroke: f ? color : shade(color, -0.32), thick, cap: "round" }); if (f && thick / g.px > 2) g.line(q.p.map(([x, y]) => [x - thick * 0.1, y - thick * 0.2]), { stroke: shade(color, 0.5), thick: thick * 0.24, cap: "round" }).line(q.p.map(([x, y]) => [x + thick * 0.08, y + thick * 0.3]), { stroke: shade(color, -0.3), thick: thick * 0.26, alpha: 0.7, cap: "round" }); } }, { layer: L + (f ? 0.25 : -0.25) });
  return w;
}

// ---- 3. On the road
/** The two wheels of the field, KIND.car and KIND.bike. R: outer radius (310, 340). sink: how much a loaded tire flattens (9, 4), so a hub stands at z 301 and 336. roll: turn = distance / roll (304, 338). patch: the print it makes, [along, across] ([150, 122], [100, 22]). wide: 164, 30. rim: where the spokes end (176, 296). hub: [radius, along] of the two spoke rings on the hub. */
export const KIND = {
  car: { R: 310, wide: 164, sink: 9, roll: 304, patch: [150, 122], rim: 176, spokes: 30, reach: [6, 22], cross: 1.05, wire: 5, hub: [[52, -50], [38, 46]],
    tire: [[194, -69], [205, -66], [212, -75], [238, -81], [264, -82], [286, -78], [299, -70], [307, -58], [310, -24], [310, 24], [307, 58], [299, 70], [286, 78], [264, 82], [238, 81], [212, 75], [205, 66], [194, 69]], barrel: [[194, 69], [181, 54], [176, 26], [176, -26], [181, -54], [194, -69]], tread: [8, 9, 10], mark: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  bike: { R: 340, wide: 30, sink: 4, roll: 338, patch: [100, 22], rim: 296, spokes: 16, reach: [2, 2], cross: 1.25, wire: 2.2, hub: [[24, -28], [24, 28]],
    tire: [[299, -10.5], [314, -11.5], [317, -12.5], [322, -14.5], [328, -15], [334, -12.5], [338, -8], [340, -3], [340, 3], [338, 8], [334, 12.5], [328, 15], [322, 14.5], [317, 12.5], [314, 11.5], [299, 10.5]], barrel: [[299, 10.5], [296, 6], [296, -6], [299, -10.5]], tread: [6, 7, 8], mark: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
};
/** Where every spoke starts (on the rim) and ends (on the hub): { rim, hub, side: -1 or 1, lead: true if it pulls forward, i }. Each ring crosses its spokes, like real lacing. */
export function spokesOf({ at, axis = Y, kind = "car", turn = 0 }) {
  const K = KIND[kind], out = []; for (const side of [0, 1]) for (let i = 0; i < K.spokes; i++) { const lead = i % 2 === 0, a = turn + ((i + (side ? 0.5 : 0)) / K.spokes) * TAU, h = K.hub[side], s = side ? 1 : -1; out.push({ i, side: s, lead, a, rim: spot(at, K.rim, a, s * K.reach[lead ? 0 : 1], axis), hub: spot(at, h[0], a + (lead ? K.cross : -K.cross), h[1] + (lead ? 2.5 : -2.5) * (K.wire / 5), axis) }); } return out;
}
/** A wire wheel. at: the middle of its hub (for a loaded wheel on the road, z is R - sink). kind: "car" or "bike". turn: where the painted mark is. ground: height of the road, which flattens the tire. mark: false leaves the paint off.
 *  bare: true leaves out the tire. spokeColor(spoke) colors single spokes (see spokesOf). hub: false leaves the middle open. A brake or shaft that sits inside the wheel goes on layer + 0.42. */
export function wheel(w, look, { at, axis = Y, kind = "car", turn = 0, ground, mark = true, bare = false, spokeColor, hub = true, layer, alpha: al, color }) {
  const K = KIND[kind], L = layer ?? near(w, at), { g } = w, { A } = basis(axis), ea = dot3(A, w.eye), car = kind === "car", o = { at, axis, alpha: al }, inside = shade(look.steel, -0.12);
  const squash = ground == null ? undefined : (q, r) => { if (q[2] > ground + 90) return q; const low = clamp(1 - (q[2] - ground) / 90) * clamp((r - K.rim) / 60), off = dot3(sub3(q, at), A); return add3([q[0], q[1], Math.max(q[2], ground)], A, off * 0.12 * low); };
  turned(w, { ...o, profile: K.barrel, color: inside, gloss: 0.3, layer: L, width: 1 });
  // spokes: far ring, hub, near ring
  const all = spokesOf({ at, axis, kind, turn }), first = ea > 0 ? -1 : 1, d = K.wire;
  for (const [k, side] of [[0.1, first], [0.3, -first]]) w.paint(at, () => g.with({ alpha: al }, () => { for (const lead of [true, false]) {
    const set = all.filter((s) => s.side === side && s.lead === lead), seg = set.map((s) => [w.p(s.rim), w.p(s.hub)]), dim = side === first ? -0.14 : 0, nip = car ? 0.09 : 0.045; if (!seg.length) continue;
    g.line(seg, { stroke: look.edge, thick: d + (d / g.px > 1.6 ? 1.7 : 0.9) * g.px, cap: "butt" });
    if (spokeColor) set.forEach((s, i) => g.line(seg[i], { stroke: spokeColor(s) ?? shade(look.steel, dim), thick: d, cap: "butt" })); else g.line(seg, { stroke: shade(look.steel, dim), thick: d, cap: "butt" });
    if (d / g.px > 2.4) g.line(seg.map(([p, q]) => [[p[0] - d * 0.2, p[1] - d * 0.2], [q[0] - d * 0.2, q[1] - d * 0.2]]), { stroke: shade(look.steel, 0.6 + dim), thick: d * 0.26, cap: "butt" });
    if (d / g.px > 0.8) { const n = seg.map(([p, q]) => [p, [lerp(p[0], q[0], nip), lerp(p[1], q[1], nip)]]); g.line(n, { stroke: look.edge, thick: d * 1.7 + 1.6 * g.px, cap: "butt" }).line(n, { stroke: shade(look.brass, dim), thick: d * 1.7, cap: "butt" }); }
  } }), { layer: L + k });
  if (hub) { if (car) { const [[r0, a0], [r1, a1]] = K.hub; turned(w, { ...o, color: look.steel, gloss: 0.5, layer: L + 0.2, profile: [[0, a0 - 2], [20, a0 - 2], [20, a0 - 10], [30, a0 - 10], [r0 + 6, a0 - 6], [r0 + 6, a0 + 6], [34, a0 + 12], [30, 0], [29, a1 - 10], [r1 + 6, a1 - 6], [r1 + 6, a1 + 6], [24, a1 + 10]], colors: [shade(look.steel, -0.75), shade(look.steel, -0.55)], ticks: [{ n: 20, turn, bands: [3], from: 0.1, to: 0.42, alpha: 0.6 }] }); knockoff(w, look, { ...o, turn, along: a1 + 10, layer: L + (ea > 0 ? 0.6 : 0.05) }); }
    else turned(w, { ...o, color: look.steel, gloss: 0.5, layer: L + 0.2, profile: [[0, -50], [5, -50], [5, -40], [11, -40], [13, -33], [27, -31], [27, -26], [12, -22], [12, 22], [27, 26], [27, 31], [13, 33], [11, 40], [5, 40], [5, 50], [0, 50]] }); }
  if (bare) return turned(w, { ...o, profile: K.tire.slice(0, 2), color: look.steel, layer: L + 0.5 }), turned(w, { ...o, profile: K.tire.slice(-2), color: look.steel, layer: L + 0.5 });
  const n = K.tire.length - 1, skin = range(n, (i) => (i === 0 || i === n - 1 ? look.steel : !car && (i === 1 || i === n - 2) ? look.steel : !car && !K.tread.includes(i) && (i < 5 || i > n - 6) ? look.tan : color ?? look.rubber)), T = K.tread, last = T.length - 1;
  turned(w, { ...o, profile: K.tire, colors: skin, only: (i) => (ea > 0 ? i > 1 : i < n - 2), gloss: 0.1, layer: L + 0.5, warp: squash, crease: 0.72, mark: mark && { turn, half: K.patch[0] / 2 / K.R, bands: K.mark },
    ticks: car ? [{ n: 58, turn, bands: [T[0]], alpha: 0.75, width: 1.3, lean: 0.035 }, { n: 58, turn: turn + 0.05, bands: [T[last]], alpha: 0.75, width: 1.3, lean: -0.035 }, { n: 58, turn: turn + 0.03, bands: [T[1]], alpha: 0.75, width: 1.3, lean: 0.06, from: 0.12, to: 0.88 }, { n: 58, turn, bands: [T[0] - 1], alpha: 0.6, from: 0.3 }, { n: 58, turn, bands: [T[last] + 1], alpha: 0.6, to: 0.7 }] : [{ n: 150, turn, bands: [T[0], T[last]], alpha: 0.45, min: 2 }] });
  if (car) turned(w, { ...o, profile: ea > 0 ? [[241, 81.4], [236, 81.2]] : [[236, -81.2], [241, -81.4]], color: look.cream, edge: null, layer: L + 0.55, warp: squash });
  return w;
}
/** The winged nut that holds a car's wire wheel on. */
function knockoff(w, look, { at, axis, turn, along, layer, alpha: al }) {
  const { A } = basis(axis); turned(w, { at: add3(at, A, along), axis, profile: [[26, 0], [27, 8], [18, 20], [12, 24], [0, 25]], color: look.brass, gloss: 0.6, layer, alpha: al });
  for (const k of [0, 1]) { const a = turn + 1.5708 + k * Math.PI, P0 = (r, t, z) => spot(at, r, a + t, along + z, axis); loft(w, { a: [P0(12, -0.5, 8), P0(46, -0.2, 14), P0(50, 0, 14), P0(46, 0.2, 14), P0(12, 0.5, 8)], b: [P0(12, -0.5, 18), P0(46, -0.16, 24), P0(50, 0, 24), P0(46, 0.16, 24), P0(12, 0.5, 18)], color: look.brass, layer: layer + 0.02, alpha: al }); }
}
/** The shadow a wheel throws on the road, lighter where the light comes through the spokes. */
export function wheelShadow(w, look, { at, axis = Y, kind = "car", ground = 0, strength = 0.34, layer = -1e5 }) {
  const K = KIND[kind], { g, light: Q } = w, fall = (q) => w.p(add3(q, Q, -(q[2] - ground) / Q[2])), N = K.R / g.px < 160 ? 44 : 80, half = K.wide / 2.4, way = (l) => (l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? l : [...l].reverse());
  const ring = (r, a) => range(N, (i) => fall(spot(at, r, (i / N) * TAU, a, axis))), [o0, o1] = [-half, half].map((a) => ring(K.R - 6, a)), mid = ring(K.R, 0), [i0, i1] = [-half, half].map((a) => ring(K.rim + 14, a)), join = (a, b) => range(N, (i) => way([a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]]));
  return w.paint(at, () => g.with({ alpha: strength }, () => { const body = look.shadow; g.poly([way(o0), way(i0).reverse(), way(o1), way(i1).reverse(), ...join(o0, mid), ...join(mid, o1), ...join(i0, i1)], { fill: body }); if (kind === "car") g.with({ clip: i0 }, () => g.poly(i1, { fill: body, alpha: 0.5 })); }), { layer });
}
/** The print a tire leaves, block by block: whatever lies under it shows through the grooves. at: its middle on the road [x, y]. dir: the way the wheel rolls. from and to (0 to 1) let it appear as the wheel rolls over it. blocks: false leaves out the slanted grooves. Seen from under a glass road (pitch below 0), give it a high layer. */
export function print(w, look, { at, dir = 0, kind = "car", z = 0, color = look.mark, strength = 1, from = 0, to = 1, blocks = kind === "car", layer = -9e4 }) {
  const [l, b] = KIND[kind].patch, { g } = w, u = [Math.cos(dir), Math.sin(dir), 0], v = [-Math.sin(dir), Math.cos(dir), 0], x0 = lerp(-l / 2, l / 2, from), x1 = lerp(-l / 2, l / 2, to), end = (y) => (l / 2) * Math.max(0, 1 - Math.abs(y / (b / 2)) ** 4.5) ** 0.5;
  if (x1 - x0 < 1 || strength <= 0) return w; const ribs = kind === "car" ? [[-61, -27, 9], [-21, 21, 14], [27, 61, -9]] : [[-11, 11, 0]], n = 9, step = (l * 1.02) / 9, half = 1.8;
  return w.decal([at[0], at[1], z], u, v, () => { for (const [y0, y1, slant] of ribs) for (let i = blocks ? -5 : 0; i < (blocks ? 5 : 1); i++) {
    const low = [], high = []; for (let k = 0; k <= n; k++) { const q = k / n, y = lerp(y0, y1, q), e = end(y), a = Math.max(-e, x0, blocks ? i * step + slant * q + half : -l), c = Math.min(e, x1, blocks ? (i + 1) * step + slant * q - half : l); if (c > a) low.push([a, y]), high.push([c, y]); }
    if (low.length > 1) g.poly([...low, ...high.reverse()], { fill: color, alpha: 0.94 * strength }); } }, { layer });
}
/** A bump in the road. tall: its height. half: from its top to its foot, along x. */
export const BUMP = { tall: 74, half: 250 };
/** How high that bump is, x away from its top. */
export const hill = (x) => (Math.abs(x) < BUMP.half ? BUMP.tall * Math.cos((x / BUMP.half) * (Math.PI / 2)) ** 2 : 0);
/** How far a car's wheel is lifted when the top of the bump is x ahead of its hub. The round tire feels it early, so the lift starts before the hub gets there. */
export const rise = (x) => { const R = KIND.car.R; let h = 0; for (let q = -200; q <= 200; q += 10) h = Math.max(h, hill(q - x) + Math.sqrt(R * R - q * q) - R); return h; };
/** The bump itself, a wedge of the road. at: [x, y] of its top. wide: its size along y. k: 0 is flat, 1 is full height. */
export function bump(w, look, { at, wide = 380, k = 1, color = look.tan, layer = -8.5e4 }) { const line = (y) => range(25, (i) => { const q = lerp(BUMP.half, -BUMP.half, i / 24); return [at[0] + q, y, k * hill(q)]; }); return loft(w, { a: line(at[1] + wide / 2), b: line(at[1] - wide / 2), color, layer }); }
/** The road turned to glass, to be seen from below (pitch about -34). x, y: how far it reaches, [from, to]. Its far edge shows its thickness. Draw prints on it with a layer above this one. */
export function glass(w, look, { x = [-1500, 1500], y = [-900, 330], deep = 30, sheen = [[300, 366], [392, 412]], strength = 1, layer = 2e5 }) {
  const { g } = w, P = (a, b, z = -deep) => w.p([a, b, z]), [x0, x1] = x, [y0, y1] = y, lean = (y1 - y0) * 0.31;
  return w.paint([0, y1, 0], () => g.with({ alpha: strength }, () => { g.poly([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], { fill: look.cream, alpha: 0.11 }).poly([P(x0, y1, 0), P(x1, y1, 0), P(x1, y1), P(x0, y1)], { fill: mix(look.enamel, look.ground, 0.5), alpha: 0.5 }); for (const [a, b] of sheen) g.poly([P(a, y0), P(b, y0), P(b - lean, y1), P(a - lean, y1)], { fill: look.cream, alpha: 0.13 }); g.line([[P(x0, y1), P(x1, y1)], [P(x0, y1, 0), P(x1, y1, 0)]], { stroke: look.ink, width: 1, alpha: 0.7 }); }), { layer });
}
/** A handprint at true size, 185 long, to hold a tire's print against. at: the middle of the palm on the road [x, y]. dir: the way the fingers point. mirror: the other hand. */
export function handprint(w, look, { at, dir = 0, z = 0, color = look.ink, groove = look.ground, strength = 1, mirror = false, layer = -9e4 }) {
  const { g } = w, u = [Math.cos(dir), Math.sin(dir), 0], v = [-Math.sin(dir), Math.cos(dir), 0], Q = ([x, y]) => [y, mirror ? x : -x], fill = { fill: color, alpha: 0.92 * strength }; if (strength <= 0) return w;
  return w.decal([at[0], at[1], z], u, v, () => {
    g.poly(through([[-22, -49], [2, -53], [25, -48], [36, -24], [41, 6], [41, 30], [30, 41], [12, 47], [-8, 50], [-28, 47], [-38, 34], [-39, 12], [-41, -10], [-36, -34]], 8, true).map(Q), fill);
    g.line([[[-38, 24], [-20, 15], [-8, -8], [-10, -44]], [[-38, 27], [-10, 17], [14, 4], [33, -6]], [[41, 13], [20, 15], [0, 25], [-12, 42]]].map((l) => through(l, 8).map(Q)), { stroke: groove, thick: 2.6, alpha: 0.8 * strength });
    for (const [x, y, lean, wide, ...pads] of [[-29.5, 50, -0.13, 18.5, 24, 20, 21], [-9, 53, -0.02, 19.5, 27, 23, 22], [12, 50, 0.08, 18.5, 26, 22, 21], [32, 43, 0.22, 16, 19, 16, 18], [-47, -8, -0.66, 22, 30, 29]]) { const d = [Math.sin(lean), Math.cos(lean)], n = [d[1], -d[0]]; let k = 0;
      for (const l of pads) { const c = add([x, y], d, k + l / 2), h = l / 2, b = wide / 2, m = Math.min(h, b) * 0.8, box = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([sx, sy]) => range(5, (i) => { const a = (i / 4) * (Math.PI / 2), [p, q] = sx * sy > 0 ? [Math.cos(a), Math.sin(a)] : [Math.sin(a), Math.cos(a)]; return add(add(c, n, sx * (b - m + m * p)), d, sy * (h - m + m * q)); })); g.poly(box.map(Q), fill); k += l + 1.7; } }
  }, { layer });
}
/** Spring and damper in one leg. base: where it meets the wheel's knuckle. top: where it meets the car. The gap between them can change: the coil and the rod follow. */
export function strut(w, look, { base, top, r = 50, layer }) {
  const d = sub3(top, base), l = len3(d), A = unit3(d), at = (k) => add3(base, A, k), L = layer ?? near(w, mid3([base, top])), seat = 150;
  turned(w, { at: base, axis: A, profile: [[0, 0], [27, 0], [27, 210], [22, 216], [9, 216], [9, l], [0, l]], color: look.enamel, colors: [look.enamel, look.enamel, look.enamel, look.steel, look.steel, look.steel], gloss: 0.4, layer: L });
  turned(w, { at: at(seat - 12), axis: A, profile: [[27, -8], [r + 14, 0], [r + 16, 9], [r + 12, 12], [27, 12]], color: look.enamel, layer: L - 0.05 });
  coil(w, look, { from: at(seat), to: at(l - 8), r, turns: 6.5, thick: 12, layer: L });
  return turned(w, { at: at(l - 8), axis: A, profile: [[0, 0], [r + 16, 0], [r + 18, 10], [34, 18], [30, 34], [0, 34]], color: look.enamel, layer: L + 0.3 });
}
/** Everything that holds one front wheel to the car: strut, lower arm, and the knuckle the wheel turns on. hub: the middle of the wheel, which may rise and fall. top: where the strut meets the car. pivots: where the lower arm swings. side: 1 for the left wheel, -1 for the right. */
export function suspension(w, look, { hub, side = 1, top = [-36, 520, 815], pivots = [[-150, 290, 232], [90, 290, 232]] }) {
  const Q = (p) => [p[0], p[1] * side, p[2]], from = (x, y, z) => [hub[0] + x, hub[1] - side * y, hub[2] + z], ball = from(0, 92, -96), base = from(-8, 106, 50), L = (p, k = 0) => near(w, p) + k;
  for (const q of pivots) { const c = Q(q); bar(w, { from: ball, to: c, r: 14, color: look.enamel, layer: L(mid3([ball, c]), -60) }); bar(w, { from: add3(c, [1, 0, 0], -24), to: add3(c, [1, 0, 0], 24), r: 20, color: look.steel, layer: L(c, -50) }); }
  w.sphere({ at: ball, r: 19, color: look.steel, layer: L(ball, -59) }); bar(w, { from: ball, to: from(0, 66, 0), r: 17, color: look.steel, layer: L(ball, -58) }); bar(w, { from: from(0, 66, 0), to: add3(base, [0, 0, 34]), r: 21, color: look.steel, layer: L(ball, -57) });
  return strut(w, look, { base, top: Q(top), layer: L(base, -20) });
}

// ---- 4. The drive. Engine (near us) -> clutch -> gearbox -> differential -> half shaft -> wheel (far). All shafts run along y.
/** The numbers of the car. half: hub to middle. base: front axle to rear axle. pairs: teeth on the engine's shaft and on the output shaft, first gear to fourth. last: the small gear that turns the big ring on the differential. CAR.crank and CAR.out: from the axle line to the engine's shaft and to the gearbox's output shaft, [x, 0, z]. The rest is for the gearbox. */
export const CAR = { half: 690, base: 2200, axle: 301, module: 2.5, pairs: [[14, 48], [21, 41], [27, 35], [32, 30]], last: [17, 67], lastModule: 3, toOut: 1.21, toIn: 1.13, rows: [52, 108, 152, 208] };
const beside = (a, d) => [Math.sin(a) * d, 0, Math.cos(a) * d];
/** Where the output shaft and the engine's shaft stand, measured from the axle line. */
CAR.out = beside(CAR.toOut, ((CAR.last[0] + CAR.last[1]) * CAR.lastModule) / 2); CAR.crank = add3(CAR.out, beside(CAR.toIn, ((CAR.pairs[0][0] + CAR.pairs[0][1]) * CAR.module) / 2));
/** The angle of every shaft, from one of them. Give { ring } (the differential) or { input } (the engine's shaft), and the gear, 1 to 4. ratio: engine turns for one turn of the wheel. */
export function train({ ring, input, gear = 3 }) {
  const [a, b] = CAR.pairs[gear - 1], [p, r] = CAR.last; let out;
  if (input == null) { out = mesh(ring, r, p, CAR.toOut); input = mesh(out, b, a, CAR.toIn); } else { out = mesh(input, a, b, CAR.toIn + Math.PI); ring = mesh(out, p, r, CAR.toOut + Math.PI); }
  return { ring, out, input, gear, ratio: (b / a) * (r / p), free: CAR.pairs.map(([m, n], i) => (i === gear - 1 ? out : mesh(input, m, n, CAR.toIn + Math.PI))) };
}
/** A four speed gearbox, open. at: a point on the engine's shaft, level with the last small gear (the pinion). It reaches 240 toward the wheel, and `reach` toward the engine. t: what train() returned. slide: 0 is out of gear, 1 is locked. The pair in use is brass, so the path of the power shows (power: false makes all steel). marks: false leaves out the red teeth. forks: false leaves out the blue forks that slide the gears, and their rail. */
export function gearbox(w, look, { at, t, slide = 1, marks = true, forks = true, power = true, reach = 60 }) {
  const o = add3(at, sub3(CAR.out, CAR.crank)), on = (p, y) => add3(p, Y, y), rows = CAR.rows, m = CAR.module;
  rod(w, look, { at, cuts: [at[1] - reach, at[1] + 240, ...rows.map((y) => at[1] + y)], r: 13, turn: t.input }); rod(w, look, { at: o, cuts: [o[1] - 34, o[1] + 240, o[1], ...rows.map((y) => o[1] + y)], r: 15, turn: t.out, splines: 14 });
  cog(w, look, { at: o, teeth: CAR.last[0], module: CAR.lastModule, face: 30, turn: t.out, helix: -1, bore: 0, mark: marks, web: 0, color: power ? look.brass : look.steel });
  CAR.pairs.forEach(([a, b], i) => { const y = rows[i], far = i % 2 ? -1 : 1, used = power && i === t.gear - 1 && slide > 0.5, color = used ? look.brass : look.steel;
    cog(w, look, { at: on(at, y), teeth: a, module: m, turn: t.input, helix: 1, bore: 0, mark: marks, web: 0, color }); cog(w, look, { at: on(o, y), teeth: b, module: m, turn: t.free[i], helix: -1, bore: 15, mark: marks, color }); cog(w, look, { at: on(o, y + far * 13), teeth: 26, module: 1.7, face: 8, turn: t.free[i], bore: 15, color: shade(color, -0.12), mark: false, web: 0 }); });
  for (const k of [0, 1]) { const mine = Math.floor((t.gear - 1) / 2) === k, S = on(o, (rows[k * 2] + rows[k * 2 + 1]) / 2 + (mine ? ((t.gear - 1) % 2 ? 9 : -9) * slide : 0)), L = near(w, S), c = polar(1, -0.7);
    turned(w, { at: S, profile: [[15, -11], [31, -11], [31, -4], [27, -4], [27, 4], [31, 4], [31, 11], [15, 11]], color: look.brass, gloss: 0.4, layer: L, ticks: [{ n: 26, turn: t.out, bands: [1, 5], alpha: 0.5 }] });
    if (forks) { const arc = [...range(15, (i) => polar(41, -0.7 + lerp(-1.6, 1.6, i / 14))), ...range(15, (i) => polar(29, -0.7 + lerp(1.6, -1.6, i / 14)))]; slab(w, { at: on(S, -3), u: [0, 0, 1], v: [1, 0, 0], shape: arc, h: 6, color: look.enamel, layer: L + 0.004 }); bar(w, { from: add3(S, [c[1] * 41, 0, c[0] * 41]), to: add3(S, [c[1] * 92, 0, c[0] * 92]), r: 7, color: look.enamel, layer: L + 0.006 }); } }
  if (forks) { const c = polar(92, -0.7), R = add3(o, [c[1], 0, c[0]]); bar(w, { from: on(R, 30), to: on(R, 230), r: 7, color: look.steel, layer: near(w, on(R, 232)) - 30 }); }
  return w;
}
/** The clutch. at: the middle of the friction disc, on the shaft. The engine is on the near side (-y). engine, disc: the two angles. gap: how far, in millimeters, the engine's two faces stand off the disc on either side (0 is gripping, 1.5 is let go, 60 or more is taken apart). part: "flywheel", "disc" or "cover" draws one piece. */
export function clutch(w, look, { at, engine = 0, disc = 0, gap = 0, part, layer }) {
  const F = add3(at, Y, -19 - gap), C = add3(at, Y, gap), lay = (p, k = 0) => (layer == null ? near(w, p) : layer) + k, { g } = w, face = dot3(Y, w.eye) > 0 ? 1 : -1, dark = shade(look.steel, -0.2), on = (c, r, a, y) => spot(c, r, a, y);
  const bolts = (c, n, r, y, turn, L, rr = 6) => range(n, (i) => turned(w, { at: on(c, r, turn + (i / n) * TAU, y), profile: face > 0 ? [[rr, 0], [rr, 4], [0, 4]] : [[0, -4], [rr, -4], [rr, 0]], color: look.steel, layer: L, width: 0.9 }));
  if (!part || part === "flywheel") { turned(w, { at: F, profile: [[0, -14], [36, -14], [40, -10], [112, -10], [118, -14], [138, -14], [138, 14], [116, 14], [0, 14]], color: dark, gloss: 0.35, layer: lay(F, -0.02), mark: { turn: engine, half: 0.09, bands: [3, 4, 5, 6] }, ticks: [{ n: 96, turn: engine, bands: [5], alpha: 0.8, min: 2.4 }] }); if (face < 0) bolts(F, 6, 24, -14, engine, lay(F, -0.01), 5); else ringFace(w, F, 14, 74, 114, shade(look.steel, 0.1), lay(F, -0.01)); }
  if (!part || part === "disc") {
    const L = lay(at); turned(w, { at, profile: [[24, -2.5], [80, -2.5], [80, 2.5], [24, 2.5]], color: look.steel, layer: L });
    turned(w, { at, profile: [[74, -4.5], [112, -4.5], [112, 4.5], [74, 4.5]], color: look.tan, gloss: 0.05, layer: L + 0.004, mark: { turn: disc, half: 0.11 }, ticks: [{ n: 24, turn: disc, bands: [0, 2], alpha: 0.55, width: 1.2 }] });
    for (let i = 0; i < 6; i++) { const a = disc + ((i + 0.5) / 6) * TAU; bar(w, { from: on(at, 50, a - 0.27, 0), to: on(at, 50, a + 0.27, 0), r: 7.5, color: look.brass, layer: L + 0.006 }); }
    turned(w, { at, profile: [[15, -14], [24, -14], [24, 14], [15, 14]], color: look.steel, layer: L + 0.008, ticks: [{ n: 14, turn: disc, bands: [0, 2], alpha: 0.8 }] }); if (face < 0) ringFace(w, at, -14.1, 0, 14.5, shade(look.steel, -0.7), L + 0.009);
  }
  if (!part || part === "cover") {
    const L = lay(C); turned(w, { at: C, profile: [[74, 6], [114, 6], [114, 18], [74, 18]], color: look.steel, gloss: 0.4, layer: L + (face < 0 ? 0.02 : 0) }); if (face < 0) ringFace(w, C, 5.9, 76, 112, shade(look.steel, 0.1), L + 0.021);
    w.paint(C, () => { for (let i = 0; i < 18; i++) { const a = engine + (i / 18) * TAU, q = [[98, -0.14, 26], [98, 0.14, 26], [60, 0.13, 34], [32, 0.13, 40], [32, -0.13, 40], [60, -0.13, 34]].map(([r, d, y]) => w.p(on(C, r, a + d, y))); g.poly(q, { fill: shade(look.steel, face > 0 ? -0.32 : -0.45), stroke: look.edge, width: 0.9 }); } }, { layer: L + (face < 0 ? 0.01 : 0.03) });
    turned(w, { at: C, profile: [[118, 4], [134, 4], [134, 10], [124, 14], [118, 34], [84, 44], [84, 38], [110, 30], [118, 4]], color: look.enamel, gloss: 0.35, layer: L + (face < 0 ? 0 : 0.04), mark: { turn: engine, half: 0.09, bands: [1, 2, 3, 4] } }); if (face > 0) bolts(C, 9, 129, 11, engine, L + 0.045, 4);
  }
  return w;
}
/** A flat ring on the face of something that turns, y along the shaft from its middle. */
export function ringFace(w, at, y, r0, r1, fill, layer) { const c = (r) => range(64, (i) => w.p(spot(at, r, (i / 64) * TAU, y))); return w.paint(at, () => w.g.poly(r0 ? [c(r1), c(r0)] : c(r1), { fill, stroke: shade(fill, -0.4), width: 0.7, rule: "evenodd" }), { layer }); }
/** The differential. at: its middle, on the axle line. ring, left, right: the angles of the ring and of the two half shafts (their average is always the ring). reach: how far the shafts stick out [toward -y, toward +y]. The ring stands 58 toward +y, so put `at` 58 nearer than the pinion. cage: false takes away the blue yoke that carries the two small gears. */
export function differential(w, look, { at, ring = 0, left = ring, right = 2 * ring - left, reach = [170, 170], cage = true, big = true, power = true }) {
  const up = (y) => add3(at, Y, y), { U, V } = basis(), pin = U.map((u, i) => u * Math.cos(ring) + V[i] * Math.sin(ring)), side = cross(Y, pin), M = 4.4, rel = left - ring, lay = (y, k = 0) => near(w, up(y)) + k, front = dot3(pin, w.eye);
  if (big) cog(w, look, { at: up(58), teeth: CAR.last[1], module: CAR.lastModule, face: 28, turn: ring, helix: 1, bore: 30, holes: 6, web: 0.88, color: power ? look.brass : look.steel });
  shaft(w, look, { from: up(20), to: up(reach[1]), r: 13, turn: left, layer: lay(reach[1] > 80 ? 90 : 30), stripe: [0.05, 0.95] }); shaft(w, look, { from: up(-reach[0]), to: up(-20), r: 13, turn: right, layer: lay(-62), stripe: [0.05, 0.95] });
  if (cage) { const plate = (y, h, r, long, L) => slab(w, { at: up(y), u: pin, v: side, shape: [...range(9, (i) => add([long, 0], polar(r, -1.5708 + (i / 8) * Math.PI))), ...range(9, (i) => add([-long, 0], polar(r, 1.5708 + (i / 8) * Math.PI)))], h: -h, holes: [range(24, (i) => polar(15, (i / 24) * TAU))], color: look.enamel, layer: L });
    plate(34, 9, 24, 40, lay(40)); plate(-50, 9, 24, 40, lay(-54));
    for (const k of [-1, 1]) { const c = add3(at, pin, k * 58), b = [[-15, -6], [15, -6], [15, 6], [-15, 6]].map(([a, d]) => add3(add3(add3(c, side, a), pin, d), Y, -50)), a = b.map((q) => add3(q, Y, 86)), cc = dot3(cross(sub3(b[1], b[0]), sub3(b[2], b[1])), Y) > 0; loft(w, { a: cc ? b : [...b].reverse(), b: cc ? a : [...a].reverse(), color: look.enamel, layer: lay(front * k > 0 ? -30 : 30) }); } }
  bar(w, { from: add3(at, pin, -56), to: add3(at, pin, 56), r: 7, color: look.steel, layer: lay(2) });
  for (const k of [-1, 1]) bevel(w, look, { at, axis: pin.map((v) => v * k), ref: Y, teeth: 10, partner: 16, module: M, turn: Math.PI / 10 - 1.6 * rel, bore: 7, layer: lay(0, front * k > 0 ? 0.5 : 0.1) });
  bevel(w, look, { at, axis: Y, teeth: 16, partner: 10, module: M, turn: left, bore: 13, mark: true, layer: lay(18) }); bevel(w, look, { at, axis: [0, -1, 0], teeth: 16, partner: 10, module: M, turn: -right, bore: 13, mark: true, layer: lay(-18) });
  return w;
}
/** The half shaft: a bar with a bending joint in a rubber boot at each end. from is the end with the smaller y. */
export function halfShaft(w, look, { from, to, turn = 0, layer }) {
  const d = unit3(sub3(to, from)), l = len3(sub3(to, from)), at = (k) => add3(from, d, k), lay = (p) => layer ?? near(w, p);
  shaft(w, look, { from: at(74), to: at(l - 74), r: 12, turn, stripe: [0.02, 0.98], layer: lay(at(l / 2)) - 0.1 });
  for (const e of [0, 1]) { const c = at(e ? l : 0), prof = [[0, -14], [43, -14], [43, -8], [43, 18], [38, 22], [40, 30], [31, 36], [34, 45], [25, 51], [28, 60], [19, 66], [19, 78], [0, 78]], p = e ? prof.map(([r, a]) => [r, -a]).reverse() : prof, n = p.length - 2; turned(w, { at: c, axis: d, profile: p, colors: range(n + 1, (i) => ((e ? n - i : i) < 4 ? look.steel : look.rubber)), color: look.rubber, gloss: 0.3, crease: 0.4, layer: lay(at(e ? l - 30 : 30)) + 0.1, mark: { turn, half: 0.3, bands: [e ? n - 2 : 2] } }); }
  return w;
}

// Bicycle chain, flat. Page coordinates in millimeters: x right, y down, angles clockwise from the right.
export const LINK = 12.7;
/** The radius at which a chain runs around a sprocket. */
export const sprocketR = (teeth) => LINK / (2 * Math.sin(Math.PI / teeth));
/** A sprocket's outline, cut to fit chain rollers. Rollers sit at turn + k * (360 / teeth) degrees. */
export const sprocketShape = (teeth, turn = 0, tall = 4.4) => range(teeth, (k) => { const a = turn + (k / teeth) * TAU, half = Math.PI / teeth, R = sprocketR(teeth), c = polar(R, a), top = R + tall; return [...range(7, (i) => add(c, polar(4.15, a + Math.PI + lerp(1.15, -1.15, i / 6)))), polar(R + tall * 0.45, a + half * 0.66), polar(top, a + half * 0.88), polar(top, a + half * 1.12), polar(R + tall * 0.45, a + half * 1.34)]; }).flat();
/** A sprocket, face on. arms: number of spokes in a big chainring. inner: radius of the hole. mark: a red patch by the tooth at `turn`. */
export function sprocket(g, look, { at = [0, 0], teeth, turn = 0, color = look.steel, inner, arms = 0, mark = true, alpha: al }) {
  const R = sprocketR(teeth), put = (l) => l.map((p) => add(at, p)), hole = inner ?? R * 0.45, ring = (r) => range(60, (i) => polar(r, (i / 60) * TAU)), shape = put(sprocketShape(teeth, turn));
  return g.with({ alpha: al }, () => {
    for (let i = 0; i < arms; i++) { const a = turn + ((i + 0.5) / arms) * TAU, q = [[0.12, -1.2], [0.36, -0.42], [0.62, -0.13], [0.85, -0.1], [1.05, -0.17]]; g.poly(put(through([...q, ...q.map(([r, d]) => [r, -d]).reverse()].map(([r, d]) => polar(hole * r, a + d)), 5)), { fill: color, stroke: look.edge, width: 1.1 }); }
    g.poly([shape, put(ring(hole))], { fill: g.linear(add(at, [-R, -R]), add(at, [R, R]), [[0, shade(color, 0.25)], [0.5, color], [1, shade(color, -0.25)]]), stroke: look.edge, width: 1.2, rule: "evenodd" });
    if (R - hole > 14) g.circle(at, R - 7, { stroke: shade(color, -0.35), width: 0.8 }).circle(at, hole + 3, { stroke: shade(color, -0.35), width: 0.8 });
    if (mark) g.poly(put([[hole, -1], [R - 7, -1], [R - 7, 1], [hole, 1]].map(([r, k]) => polar(r, turn + (k * Math.min(5, R * 0.14)) / r))), { fill: look.mark, stroke: look.edge, width: 0.9 });
    if (arms) g.circle(at, hole * 0.34, { fill: shade(color, 0.12), stroke: look.edge, width: 1.1 }).circle(at, hole * 0.15, { fill: shade(color, -0.4), stroke: look.edge, width: 0.9 });
  });
}
/** The path a chain takes around several wheels, as a closed list of points. wheels: [{ at, teeth or r, back: true if the chain runs around it the other way }], in the order the chain meets them, moving clockwise. */
export function chainPath(wheels) {
  const W = wheels.map((v) => ({ c: v.at, r: v.r ?? sprocketR(v.teeth), s: v.back ? -1 : 1 })), n = W.length, tie = W.map((a, i) => { const b = W[(i + 1) % n], d = sub(b.c, a.c), D = Math.hypot(d[0], d[1]), t = Math.atan2(d[1], d[0]) - Math.asin(clamp((b.s * b.r - a.s * a.r) / D, -1, 1)), q = [-Math.sin(t), Math.cos(t)]; return { out: Math.atan2(-a.s * q[1], -a.s * q[0]), into: Math.atan2(-b.s * q[1], -b.s * q[0]) }; }), pts = [];
  W.forEach((a, i) => { const from = tie[(i + n - 1) % n].into, sweep = a.s > 0 ? mod(tie[i].out - from, TAU) : -mod(from - tie[i].out, TAU), k = Math.max(2, Math.ceil((Math.abs(sweep) * a.r) / 2.5)); for (let j = 0; j <= k; j++) pts.push(polar(a.r, from + (sweep * j) / k, a.c)); });
  return pts;
}
/** Where the rollers of a chain are: one every LINK along a closed path (or an open one with open: true). run: how far the chain has moved, in millimeters. */
export function chainPins(pts, { run = 0, open = false } = {}) {
  const P = open ? pts : [...pts, pts[0]], cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist(P[i - 1], P[i])); const L = cum.at(-1), n = open ? Math.floor(L / LINK) : 2 * Math.round(L / LINK / 2), step = open ? LINK : L / n;
  let j = 1; const at = (s) => { s = open ? clamp(s, 0, L) : mod(s, L); if (s < cum[j - 1]) j = 1; while (j < P.length - 1 && cum[j] < s) j++; const u = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1); return [lerp(P[j - 1][0], P[j][0], u), lerp(P[j - 1][1], P[j][1], u)]; };
  return range(n + 1, (i) => at(i * step + (open ? mod(run, LINK * 2) : run)));
}
/** The turn a sprocket needs so that its teeth sit between the rollers. Keep the sprocket's red mark on its own turn if you want it to carry on smoothly. */
export const seat = (pins, at, teeth) => { const R = sprocketR(teeth); let best = 0, d = 1e9; for (const p of pins) { const e = Math.abs(dist(p, at) - R); if (e < d - 0.02) { d = e; best = Math.atan2(p[1] - at[1], p[0] - at[0]); } } return best; };
/** Roller chain through the given pins. mark: paints one link. */
export function chain(g, look, pins, { mark = false, color = look.steel, alpha: al } = {}) {
  const n = pins.length - 1, fine = 1 / g.px > 0.9, body = (a, b, h, c) => { const d = unit(sub(b, a)), q = perp(d), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t = Math.atan2(d[1], d[0]), cap = (p, t0) => range(7, (i) => add(p, polar(h, t0 + (i / 6) * Math.PI))); g.poly([...cap(b, t - Math.PI / 2), add(m, q, h * 0.66), ...cap(a, t + Math.PI / 2), add(m, q, -h * 0.66)], { fill: c, stroke: look.edge, width: 0.9 }); };
  return g.with({ alpha: al }, () => { if (!fine) return g.line(pins, { stroke: look.edge, thick: 8.4 + 1.4 * g.px }).line(pins, { stroke: shade(color, -0.2), thick: 8.4 }).line(pins, { stroke: shade(color, 0.3), thick: 4, dash: [LINK * 0.7, LINK * 1.3], cap: "butt" });
    for (let i = 1; i < n; i += 2) body(pins[i], pins[i + 1], 4, shade(color, -0.24)); for (let i = 0; i < n; i += 2) body(pins[i], pins[i + 1], 4.5, mark && i === 0 ? look.mark : color); for (const p of pins) g.circle(p, 1.9, { fill: shade(color, -0.35), stroke: look.edge, width: 0.7 }); });
}

// ---- 5. The engine. Four cylinders in a row along y. Cylinder 1 is nearest to us, cylinder 4 is next to the clutch. Cut open down the middle, so we look into it from ahead (+x).
/** r: half the bore. throwR: crank radius (half the stroke). rod: length between centers. pitch: cylinder to cylinder. crown: pin to the top of the piston. roof: top of the chamber above the crank. cam: height of the camshaft. fires: crank angle at which each cylinder fires. */
export const ENGINE = { r: 37, throwR: 38, rod: 130, pitch: 88, crown: 36, roof: 219, cam: 366, base: 19, lift: 6.5, tall: 392, deep: 82, fires: [0, 540, 180, 360], pins: [0, 180, 180, 0], valves: { intake: 476, exhaust: 244, half: 132 } };
/** Height of the piston's pin above the crank, for a crank angle in radians (0 is the top). */
export const pistonAt = (turn, r = ENGINE.throwR, l = ENGINE.rod) => r * Math.cos(turn) + Math.sqrt(l * l - (r * Math.sin(turn)) ** 2);
const near720 = (d) => mod(d + 360, 720) - 360;
/** How far a valve is open, in millimeters. deg: crank degrees since that cylinder fired (0 to 720). which: "intake" or "exhaust". */
export const valveLift = (deg, which) => { const u = near720(deg - ENGINE.valves[which]) / ENGINE.valves.half; return Math.abs(u) >= 1 ? 0 : ENGINE.lift * Math.cos((u * Math.PI) / 2) ** 2; };
/** What one cylinder (0 to 3) is doing when the crank is at `turn`: deg since it fired, stroke, pin and crown heights, valves, fire (1 at the bang, 0 by the end of the push). */
export function cylinderAt(turn, i) { const deg = mod((turn * 180) / Math.PI - ENGINE.fires[i], 720), a = turn + rad(ENGINE.pins[i]), z = pistonAt(a); return { deg, stroke: ["power", "exhaust", "intake", "compression"][Math.floor(deg / 180)], turn: a, pin: z, crown: z + ENGINE.crown, intake: valveLift(deg, "intake"), exhaust: valveLift(deg, "exhaust"), fire: deg < 180 ? (1 - deg / 180) ** 1.3 : 0 }; }
/** A piston. at: its pin. */
export const piston = (w, look, { at, layer, color = look.steel }) => { const r = ENGINE.r - 0.6; return turned(w, { at, axis: [0, 0, 1], profile: [[r, -24], [r, 13], [r - 2, 13], [r - 2, 16], [r, 16], [r, 20.5], [r - 2, 20.5], [r - 2, 23.5], [r, 23.5], [r, 28], [r - 2, 28], [r - 2, 31], [r, 31], [r, 34.5], [r - 1.5, 36], [0, 36]], colors: range(15, (i) => ([2, 6, 10].includes(i) ? shade(color, -0.55) : color)), color, gloss: 0.4, layer, crease: 0.3, width: 1 }); };
/** A connecting rod from the crank's pin (big end) to the piston's pin (small end). */
export function conrod(w, look, { big, small, layer, color = look.steel }) {
  const d = sub3(small, big), l = len3(d), v = d.map((q) => q / l), u = cross(Y, v), arc = (c, r, a0, a1, n = 14) => range(n + 1, (i) => add(c, polar(r, lerp(a0, a1, i / n)))), shape = [...arc([0, 0], 31, 0.62 * Math.PI, 2.38 * Math.PI), [9, 40], [7, l - 26], ...arc([0, l], 16, -0.32 * Math.PI, 1.32 * Math.PI), [-7, l - 26], [-9, 40]];
  slab(w, { at: add3(big, Y, 9), u, v, shape, h: 18, holes: [range(24, (i) => polar(9, (i / 24) * TAU, [0, l]))], color, layer });
  const face = add3(big, Y, dot3(Y, w.eye) > 0 ? 9.1 : -9.1); return w.decal(face, u, v, () => w.g.poly([[-4.5, 44], [4.5, 44], [3.4, l - 24], [-3.4, l - 24]], { fill: shade(color, -0.3) }).line([[[-31, -3], [-22, -3]], [[22, -3], [31, -3]]], { stroke: look.edge, width: 0.8 }).circle([0, 0], 22, { fill: shade(look.brass, -0.05), stroke: look.edge, width: 0.8 }).circle([0, 0], 19.5, { fill: look.steel, stroke: look.edge, width: 0.8 }), { layer: (layer ?? near(w, big)) + 0.004 });
}
/** One throw of a crankshaft: two weighted webs and the pin between them. at: on the crank's axis, in the middle of the throw. half: "far", "near" or both. */
export function throwOf(w, look, { at, turn, half, color = look.steel, mark = true }) {
  const { U, V } = basis(), c = Math.cos(turn), s = Math.sin(turn), u = U.map((q, i) => q * c + V[i] * s), v = cross(Y, u), web = [...range(13, (i) => polar(27, lerp(-1.25, 1.25, i / 12), [ENGINE.throwR, 0])), ...range(17, (i) => polar(58, lerp(2.0, TAU - 2.0, i / 16)))], front = dot3(Y, w.eye) > 0 ? 1 : -1;
  for (const k of [-front, front]) { if (half && half !== (k === front ? "near" : "far")) continue; const L = near(w, add3(at, Y, k * 17)); slab(w, { at: add3(at, Y, k > 0 ? 11 : -23), u, v, shape: web, h: 12, color, layer: L }); if (k === front && mark) w.decal(add3(at, Y, front * 23.1), u, v, () => w.g.poly([[14, -7], [60, -7], [60, 7], [14, 7]], { fill: look.mark, stroke: look.edge, width: 0.8 }), { layer: L + 0.01 }); if (k === -front) turned(w, { at: add3(at, u, ENGINE.throwR), profile: [[19.5, -11], [19.5, 11]], color, gloss: 0.5, layer: L + 0.01 }); }
  return w;
}
/** The shape of a cam lobe for a flat follower: at angle phi from the lobe's own zero, the follower stands base + lift(phi) from the axis. Flat points. */
const lobe = (which, n = 72) => { const h = (p) => ENGINE.base + valveLift((p * 360) / Math.PI, which); return range(n, (i) => { const p = (i / n) * TAU, e = 0.01, d = (h(p + e) - h(p - e)) / (2 * e), H = h(p); return [H * Math.cos(p) - d * Math.sin(p), H * Math.sin(p) + d * Math.cos(p)]; }); };
/** The whole engine. at: on the crank's axis at the clutch end (it reaches 372 toward -y). turn: the crank's angle, 0 when cylinder 1 fires, a full cycle is 4 pi. glow: how bright the burning is. block: false draws the moving parts alone. belt: false leaves off the belt to the camshaft. only: a list of cylinders to draw moving parts for. gas: false leaves the cylinders empty. */
export function engine(w, look, { at, turn = 0, glow = 1, block = true, belt = true, only = [0, 1, 2, 3], gas = true }) {
  const E = ENGINE, { g } = w, yc = (i) => at[1] - 54 - (3 - i) * E.pitch, end = at[1] - 372, P = (y, z, x = 0) => [at[0] + x, y, at[2] + z], open = mix(look.enamel, look.cream, 0.3), deep = shade(look.enamel, -0.42), back = near(w, [0, at[1] + 2, 0]), U = [0, 1, 0], Z = [0, 0, 1], cam = turn / 2;
  const cyl = range(4, (i) => ({ i, y: yc(i), ...cylinderAt(turn, i) }));
  if (block) {
    const y0 = end - at[1], y1 = 0, out = [[y0, -84], [y0 + 12, -96], [y1 - 12, -96], [y1, -84], [y1, E.tall - 14], [y1 - 14, E.tall], [y0 + 14, E.tall], [y0, E.tall - 14]];
    slab(w, { at: [at[0] - E.deep, at[1], at[2]], u: U, v: Z, shape: out, h: E.deep, color: look.enamel, layer: back, cap: open });
    w.decal([at[0] + 0.05, at[1], at[2]], U, Z, () => {
      g.hatch(out, { gap: 9, stroke: shade(open, -0.22), width: 0.7 });
      const hole = (q, f) => g.poly(q, { fill: f, stroke: look.edge, width: 1.1 }), wall = shade(look.steel, -0.12), round = (l, r) => g.linear([l, 0], [r, 0], [[0, shade(wall, -0.5)], [0.25, wall], [0.55, shade(wall, 0.25)], [1, shade(wall, -0.45)]]);
      for (const c of cyl) { const y = c.y - at[1], r = E.r;
        hole([[y - 38, -78], [y + 38, -78], [y + 38, 44], [y + r, 62], [y - r, 62], [y - 38, 44]], g.linear([0, -78], [0, 62], [[0, shade(deep, -0.2)], [1, deep]])); g.poly([[y - 38, -78], [y + 38, -78], [y + 38, -68], [y - 38, -68]], { fill: shade(look.tan, -0.35) });
        hole([[y - r, 62], [y - r, E.roof - 9], [y - 22, E.roof], [y + 22, E.roof], [y + r, E.roof - 9], [y + r, 62]], round(y - r, y + r)); g.poly([[y - r - 7, 66], [y - r, 66], [y - r, 205], [y - r - 7, 205]], { fill: shade(look.steel, -0.28), stroke: look.edge, width: 0.8 }).poly([[y + r + 7, 66], [y + r, 66], [y + r, 205], [y + r + 7, 205]], { fill: shade(look.steel, -0.28), stroke: look.edge, width: 0.8 });
        for (const k of [-1, 1]) { const x = y + k * 20; hole([[x - 11, E.roof], [x - 13, 240], [x - 13, 262], [x + 13, 262], [x + 13, 240], [x + 11, E.roof]], shade(deep, -0.1)); hole([[x - 16, 274], [x - 16, E.tall - 8], [x + 16, E.tall - 8], [x + 16, 274]], deep); }
        if (gas && c.crown < E.roof - 2) { const q = [[y - r + 1, c.crown], [y - r + 1, E.roof - 9], [y - 22, E.roof - 1], [y + 22, E.roof - 1], [y + r - 1, E.roof - 9], [y + r - 1, c.crown]], hot = c.stroke === "power" ? c.fire * glow : 0;
          if (c.stroke === "power" || (c.stroke === "compression" && c.deg > 710)) g.poly(q, { fill: g.linear([0, E.roof], [0, c.crown - 20], [[0, mix(look.cream, look.hot, 0.35)], [0.4, look.hot], [1, shade(look.hot, -0.25)]]), alpha: (0.25 + 0.75 * hot) * glow }); else g.poly(q, { fill: c.stroke === "exhaust" ? look.shadow : look.cream, alpha: c.stroke === "exhaust" ? 0.6 : c.stroke === "intake" ? 0.45 : 0.45 + 0.4 * ((c.deg - 540) / 180) }); }
      }
      g.line([[[y0, 212], [y1, 212]], [[y0, 268], [y1, 268]]], { stroke: look.edge, width: 0.9, alpha: 0.55 });
    }, { layer: back + 0.01 });
  }
  // crank, from the far end to the near one
  const crank = [at[0], 0, at[2]], put = (y) => [crank[0], y, crank[2]], main = (ya, yb) => turned(w, { at: put(ya), profile: [[0, 0], [24, 0], [24, yb - ya], [0, yb - ya]], color: look.steel, gloss: 0.5, layer: near(w, put((ya + yb) / 2)) });
  if (only.length === 4) { main(yc(3) + 23, at[1] + 2); for (const i of [0, 1, 2]) main(yc(i) + 23, yc(i + 1) - 23); main(end - 34, yc(0) - 23); }
  for (const c of cyl) if (only.includes(c.i)) { const o = put(c.y), big = add3(o, [Math.sin(c.turn), 0, Math.cos(c.turn)], E.throwR), small = P(c.y, c.pin), L = near(w, o); throwOf(w, look, { at: o, turn: c.turn, half: "far" }); conrod(w, look, { big, small, layer: L }); throwOf(w, look, { at: o, turn: c.turn, half: "near" }); piston(w, look, { at: small, layer: near(w, [0, c.y - 24, 0]) });
    if (c.fire > 0.02 && glow > 0 && gas) w.paint(small, () => g.with({ clip: [[-E.r, c.crown - 7], [E.r, c.crown - 7], [E.r, E.roof], [-E.r, E.roof]].map(([y, z]) => w.p(P(c.y + y, z))) }, () => g.glow(w.p(P(c.y, E.roof - 14)), 70, look.hot, 0.8 * c.fire * glow)), { layer: near(w, [0, c.y - 24, 0]) + 0.02 });
    ["exhaust", "intake"].forEach((which, k) => { const y = c.y + (k ? 20 : -20), z = E.roof - 1 - c[which], top = E.cam - E.base - c[which], V = (v) => near(w, [0, y, 0]) + v; // valve, spring, cup, lobe
      turned(w, { at: P(y, z), axis: Z, profile: [[0, 0], [16, 0], [16, 3], [5, 12], [3.4, 20], [3.4, top - z - 12], [0, top - z - 12]], color: shade(look.steel, 0.1), gloss: 0.5, layer: V(-0.3), width: 0.9 });
      coil(w, look, { from: P(y, 276), to: P(y, top - 5), r: 11.5, turns: 5, thick: 3.4, layer: V(0) }); turned(w, { at: P(y, top), axis: Z, profile: [[15, -15], [15, 0], [0, 0]], color: look.steel, gloss: 0.5, layer: V(0.35), width: 0.9 });
      const phi = rad(E.fires[c.i]) / 2, sh = lobe(which), A = cam - phi; slab(w, { at: P(y - 7, E.cam), u: [Math.sin(Math.PI + A), 0, Math.cos(Math.PI + A)], v: [Math.sin(Math.PI + A - Math.PI / 2), 0, Math.cos(Math.PI + A - Math.PI / 2)], shape: sh, h: 14, color: look.brass, layer: V(0.45) }); }); }
  // camshaft between its lobes, in pieces
  const cuts = [end - 34, ...cyl.flatMap((c) => [c.y - 20, c.y + 20]), at[1] - 6].sort((a, b) => a - b); cuts.slice(1).forEach((b, i) => { const a = cuts[i]; if (only.length === 4) turned(w, { at: P(a, E.cam), profile: [...(i ? [] : [[0, 0]]), [11, 0], [11, b - a]], color: look.steel, gloss: 0.5, layer: near(w, [0, (a + b) / 2, 0]) + 0.1 }); });
  if (belt) { const y = end - 22, big = 48, small = 24, wheels = [[0, big, E.cam, cam], [0, small, 0, turn]], loop = (d) => { const s = Math.asin((big - small) / E.cam); return [...range(25, (i) => lerp(-Math.PI / 2 - s, Math.PI / 2 + s, i / 24)).map((a) => [Math.sin(a) * (big + d), E.cam + Math.cos(a) * (big + d)]), ...range(17, (i) => lerp(Math.PI / 2 + s, 1.5 * Math.PI - s, i / 16)).map((a) => [Math.sin(a) * (small + d), Math.cos(a) * (small + d)])]; }, L = near(w, [0, y, 0]);
    for (const [, r, z, a] of wheels) turned(w, { at: P(y, z), profile: [[0, -13], [11, -13], [12, -10], [r * 0.6, -10], [r, -10], [r, 10], [0, 10]], color: look.steel, gloss: 0.4, layer: L, mark: { turn: a, half: 8 / r, bands: [3, 4] }, ticks: [{ n: r === big ? 36 : 18, turn: a, bands: [4], alpha: 0.8 }] });
    slab(w, { at: P(y - 8, 0), u: [1, 0, 0], v: Z, shape: loop(4), holes: [loop(0)], h: -16, color: look.rubber, layer: L + 0.1 }); }
  return w;
}

// ---- 6. The brake
/** The numbers of the brake. y: where the disc stands, measured along the axle from the middle of the hub. pad: inner radius, outer radius and half its angle. where: the caliper's angle, from the top toward the front. */
export const BRAKE = { r: 132, inner: 78, y: -66, thick: 18, gap: 5, pad: [84, 127, 0.36], where: 1 };
/** A disc brake that fits inside the car's wheel (put it on the wheel's layer + 0.42). at: the middle of the wheel's hub. turn: the wheel's. squeeze: 0 is off, 1 is pads on the disc. heat: 0 to 1, glows.
 *  The caliper has a window in its back, so the pads show. where: its angle. apart: millimeters it is lifted off the disc, away from the axle (the pads follow halfway). part: "disc" or "caliper". */
export function brake(w, look, { at, turn = 0, squeeze = 0, heat = 0, where = BRAKE.where, apart = 0, part, layer, axis = Y }) {
  const B = BRAKE, L = layer ?? near(w, at), { g } = w, { A, U, V } = basis(axis), side = dot3(A, w.eye) > 0 ? 1 : -1, hot = (c, k = 1) => mix(c, look.hot, clamp(heat * k)), h = B.thick / 2, S = (r, a, y) => spot(at, r, a, y, axis), gap = B.gap * (1 - squeeze);
  if (part !== "caliper") {
    turned(w, { at, axis, profile: [[56, B.y - 4], [56, -30]], color: shade(look.steel, -0.3), layer: L });
    turned(w, { at, axis, profile: [[B.inner, B.y - h], [B.r, B.y - h], [B.r, B.y - 3], [B.r - 5, B.y - 3], [B.r - 5, B.y + 3], [B.r, B.y + 3], [B.r, B.y + h], [B.inner, B.y + h], [B.inner, B.y - h]], colors: [hot(look.steel, 0.95), hot(look.steel), shade(look.steel, -0.6), hot(shade(look.steel, -0.7), 0.5), shade(look.steel, -0.6), hot(look.steel), hot(look.steel, 0.95), shade(look.steel, -0.4)], color: look.steel, gloss: 0.35, layer: L + 0.01, mark: { turn, half: 0.085, bands: side < 0 ? [0, 1, 5] : [1, 5, 6] }, ticks: [{ n: 24, turn: turn + 0.13, bands: [0, 6], from: 0.15, to: 0.5, lean: 0.12, alpha: 0.35 }, { n: 24, turn: turn + 0.05, bands: [0, 6], from: 0.55, to: 0.88, lean: 0.12, alpha: 0.35 }, { n: 40, turn, bands: [3], alpha: 0.9 }] });
    if (heat > 0.02) { const c = S(0, 0, B.y + side * (h + 0.1)), ring = (r) => range(72, (i) => polar(r, (i / 72) * TAU)), k = clamp(heat); w.decal(c, U, V, () => g.poly([ring(B.r), ring(B.inner)], { fill: g.radial([0, 0], B.r, [[0.59, mix(look.steel, mix(look.mark, look.hot, 0.3), k)], [0.68, mix(look.steel, look.hot, k)], [0.82, mix(look.steel, mix(look.hot, look.cream, 0.55), k)], [0.94, mix(look.steel, look.hot, k)], [1, mix(look.steel, mix(look.mark, look.hot, 0.5), k)]]), alpha: 0.85 * Math.min(1, k * 1.6), rule: "evenodd" }), { layer: L + 0.0105 }); }
    turned(w, { at, axis, profile: [[20, B.y - 12], [56, B.y - 12], [60, B.y - 9], [60, B.y - h + 2], [B.inner + 2, B.y - h - 1]], color: look.steel, gloss: 0.3, layer: L + 0.02 }); if (heat > 0.05) w.paint(at, () => g.glow(w.p(S(0, 0, B.y)), 210, look.hot, 0.35 * heat), { layer: L - 0.03 });
    for (let i = 0; i < 5; i++) turned(w, { at: S(40, turn + (i / 5) * TAU, B.y - 12), axis, profile: [[0, -7], [6.5, -7], [6.5, 0]], color: look.steel, layer: L + 0.021, width: 0.9 });
  }
  if (part !== "disc") {
    const out = U.map((u, i) => u * Math.cos(where) + V[i] * Math.sin(where)), sector = (r0, r1, a0, a1, n = 12) => [...range(n + 1, (i) => [r1, lerp(a0, a1, i / n)]), ...range(n + 1, (i) => [r0, lerp(a1, a0, i / n)])], off = (k) => (r, t, y) => add3(S(r, where + t, y), out, apart * k);
    const solid = (sh, y0, y1, k, o) => { const q = off(k), lo = Math.min(y0, y1), hi = Math.max(y0, y1); loft(w, { a: sh.map(([r, t]) => q(r, t, lo)), b: sh.map(([r, t]) => q(r, t, hi)), ...o }); }, [p0, p1, pa] = B.pad, back = [-104, -30], grip = off(1);
    // s: -1 is the side that faces the middle of the car, 1 is the side that faces the spokes. Painted from the far side to the near one
    for (const s of [-side, side]) { const front = s === side, T = L + (front ? 0.03 : -0.02), face = B.y + s * (h + gap), end = s < 0 ? back[0] : back[1], skin = end - s * 11;
      const pad = () => { solid(sector(p0, p1, -pa, pa), face, face + s * 9, 0.5, { color: look.tan, layer: T }); solid(sector(p0 - 2, p1 + 2, -pa - 0.02, pa + 0.02), face + s * 9, face + s * 13, 0.5, { color: shade(look.steel, -0.3), layer: T + (front ? 0.001 : -0.001) }); };
      const plate = () => { const c = grip(105, 0, end), hole = range(26, (i) => polar(23, (i / 26) * TAU)), rim = hole.map(([a, b]) => [0, 1, 2].map((k) => c[k] + U[k] * a + V[k] * b)); turned(w, { at: grip(105, 0, 0), axis, profile: s < 0 ? [[0, end - 2], [21, end - 2], [21, face - 13]] : [[21, face + 13], [21, end + 2], [0, end + 2]], color: look.steel, layer: T + (front ? 0.004 : -0.003) }); solid(sector(74, 158, -0.44, 0.44), end, skin, 1, { color: look.enamel, layer: T + (front ? 0.005 : -0.004), holes: front ? [rim] : [] });
        if (front) for (const k of [-1, 1]) turned(w, { at: grip(142, k * 0.36, end), axis, profile: s < 0 ? [[0, -8], [7, -8], [7, 0]] : [[7, 0], [7, 8], [0, 8]], color: look.brass, layer: T + 0.006, width: 0.9 }); };
      pad(); plate(); }
    for (const k of [-1, 1]) solid(sector(136, 158, k < 0 ? -0.44 : 0.27, k < 0 ? -0.27 : 0.44, 5), back[0] + 11, back[1] - 11, 1, { color: look.enamel, layer: L + (dot3(out, w.eye) > 0 ? 0.033 : -0.025) });
  }
  return w;
}

// ---- 7. Whole things
/** How far each front wheel must turn so that every wheel rolls around the same point. R: from that point to the middle of the back axle, in millimeters, positive for a left turn. Returns { left, right, center: [x, y] }. */
export function ackermann(R, base = CAR.base, half = CAR.half) { return { left: Math.atan(base / (R - half)), right: Math.atan(base / (R + half)), center: [-base, R] }; }
/** The numbers of the steering. pin: how far from the middle of the car each front wheel turns about. arm: length of the arm behind it. rackX, z: where the rack lies. */
export const STEER = { pin: 600, arm: 130, rackX: -150, z: 268 };
/** One front wheel, steered. side: 1 for the left wheel, -1 for the right. angle: from ackermann, positive to the left. Returns points and a direction: pin (what it turns about), hub and axis (pass both to wheel, brake and wheelShadow), arm (the end of its steering arm). */
export const knuckle = (side, angle, z = CAR.axle) => { const p = [0, side * STEER.pin, z], c = Math.cos(angle), s = Math.sin(angle), turn = ([x, y]) => [p[0] + x * c - y * s, p[1] + x * s + y * c, z], d = CAR.half - STEER.pin; return { pin: p, hub: turn([0, side * d]), axis: [-s, c, 0], arm: turn([-STEER.arm, -side * STEER.arm * (STEER.pin / CAR.base)]) }; };
/** Rack, tie rods, column and steering wheel. left, right: the angles of the two front wheels. column: false leaves off the column and the steering wheel. layer: for the rack and its rods. */
export function steering(w, look, { left = 0, right = 0, column = true, layer = near(w, [0, 0, 0]) - 700 }) {
  const Z = STEER.z, a = knuckle(1, left, Z).arm, b = knuckle(-1, right, Z).arm, shift = (a[1] - knuckle(1, 0, Z).arm[1] + (b[1] - knuckle(-1, 0, Z).arm[1])) / 2, X = STEER.rackX, turn = (shift / 60) * Math.PI * 1.4;
  bar(w, { from: [X, -330 + shift, Z], to: [X, 330 + shift, Z], r: 11, color: look.steel, layer }); bar(w, { from: [X, -215, Z], to: [X, 215, Z], r: 22, color: look.enamel, layer: layer + 0.1 });
  for (const [q, k] of [[a, 1], [b, -1]]) bar(w, { from: [X, k * 330 + shift, Z], to: q, r: 8, color: look.steel, balls: look.brass, layer: layer + 0.2 });
  if (column) { const p = [X, 330 - 40, Z + 12], q = [-880, 330, 760], ax = unit3(sub3(q, p)), T = near(w, [0, 330, 0]), { U, V } = basis(ax), s = (r, t, k = 0) => [0, 1, 2].map((i) => q[i] + (U[i] * Math.cos(t) + V[i] * Math.sin(t)) * r + ax[i] * k); bar(w, { from: p, to: q, r: 11, color: look.steel, layer: T }); for (let i = 0; i < 3; i++) bar(w, { from: q, to: s(178, -turn + (i / 3) * TAU + Math.PI / 3), r: 8, color: look.steel, layer: T + 0.1 }); w.tube({ points: range(48, (i) => s(182, (i / 48) * TAU)), r: 12, color: look.rubber, closed: true, layer: T + 0.2 }); turned(w, { at: q, axis: ax, profile: [[0, -8], [26, -8], [30, 6], [0, 14]], color: look.brass, layer: T + 0.3 }); w.paint(q, () => w.g.line(range(7, (i) => w.p(s(182, -turn + (i - 3) * 0.05))), { stroke: look.mark, thick: 22, cap: "butt" }), { layer: T + 0.25 }); }
  return w;
}
/** The outline of a small car, drawn as wires over its working parts, with a floor and two seats. The front axle is at x = 0, the back one at x = -CAR.base. body, floor, seats: how visible each is, 0 to 1. glass: how solid the pale panels look. color: of the lines. lift: raises the shell off the car, in millimeters. */
export function carBody(w, look, { body = 1, floor = 1, seats = 1, glass = 0.2, color = look.ink, lift = 0, layer }) {
  const { g } = w, B = CAR.base, arch = (x, r = 366) => range(17, (i) => { const a = Math.PI - (i / 16) * Math.PI; return [x + r * Math.cos(a), CAR.axle + 6 + r * Math.sin(a)]; }), L = layer ?? near(w, [0, -CAR.half - 120, 0]), curve = (pts) => through(pts, 8), tucked = (q, y) => [q[0], y * (1 - clamp((q[1] - 840) / 520) * 0.24), q[1] + lift];
  const belt = curve([[640, 300], [668, 470], [640, 640], [470, 742], [-60, 806], [-440, 842], [-1300, 862], [-2050, 846], [-2500, 780], [-2620, 640], [-2630, 440], [-2590, 300]]), roof = curve([[-300, 838], [-560, 1100], [-760, 1290], [-1050, 1352], [-1500, 1350], [-1860, 1270], [-2120, 1060], [-2300, 832]]), sill = [[-2590, 300], ...arch(-B), [-B + 372, 240], [-372, 240], ...arch(0), [640, 300]];
  if (floor > 0) { const plan = [[-330, 420], [-430, 620], [-1700, 620], [-1760, 430], [-2560, 430], [-2560, -430], [-1760, -430], [-1700, -620], [-430, -620], [-330, -420]]; slab(w, { at: [0, 0, 206], u: [1, 0, 0], v: [0, 1, 0], shape: plan, h: 26, color: look.cream, alpha: floor, layer: L - 4000 }); }
  if (seats > 0) for (const y of [330, -330]) { const o = { color: look.tan, gloss: 0.1, alpha: seats }, side = (pts, y0) => slab(w, { at: [0, y0 + 215, 0], u: [1, 0, 0], v: [0, 0, 1], shape: pts, h: 430, layer: near(w, [0, y, 0]) - 1, ...o }); side([[-1130, 250], [-1110, 400], [-1120, 440], [-1590, 390], [-1600, 250]], y); side([[-1500, 390], [-1590, 390], [-1790, 960], [-1760, 1000], [-1700, 990]], y); }
  if (body > 0) for (const y of [CAR.half + 86, -CAR.half - 86]) { const s = Math.sign(y), at = (q, k = 1) => [q[0], y * k, q[1] + lift], front = s < 0, tuck = (q) => tucked(q, y); w.paint([0, y, 0], () => g.with({ alpha: body * (front ? 1 : 0.55) }, () => { if (glass > 0) { const pane = (pts, k) => g.poly(pts.map(w.p), { fill: look.cream, alpha: glass * k }); const over = (l, f) => [...l.map((q) => f(q, y)), ...l.map((q) => f(q, -y)).reverse()], flat = (q, yy) => [q[0], yy, q[1] + lift]; if (front) { pane(over(roof, tucked), 0.55); pane(roof.map((q) => tucked(q, y)), 0.55); pane(over(belt.filter((q) => q[0] > -310), flat), 0.7); pane(over(belt.filter((q) => q[0] < -2290), flat), 0.7); } pane([...belt, ...sill].map((q) => at(q)), 1); } g.line([belt.map((q) => w.p(at(q))), sill.map((q) => w.p(at(q))), roof.map((q) => w.p(tuck(q)))], { stroke: color, width: front ? 1.5 : 1.1 }).line([[[-1240, 860], [-1240, 1352]], [[-1240, 860], [-1240, 240]], [[-430, 842], [-430, 240]]].map((l) => l.map((q) => w.p(tuck(q)))), { stroke: color, width: 0.9, alpha: 0.7 }); if (!front) g.line([0.5, 7, 14, 22, 30, 38, 46, 54].map((k) => { const q = roof[Math.min(roof.length - 1, Math.round(k))], a = tuck(q), n = 13; return range(n, (i) => { const u = (i / (n - 1)) * 2 - 1; return w.p([a[0], a[1] * u, a[2] + 26 * (1 - u * u)]); }); }), { stroke: color, width: 0.9 }).line([[668, 470], [640, 640], [470, 742], [-2500, 780], [-2630, 440]].map((q) => range(13, (i) => { const u = (i / 12) * 2 - 1; return w.p([q[0] + 40 * Math.sign(q[0] + 900) * (1 - u ** 4), y * u, q[1] + lift]); })), { stroke: color, width: 0.9 }); }), { layer: front ? L : L - 5000 }); }
  return w;
}
/** The bicycle's own numbers: head is the angle of the steering axis, offset is how far the fork carries the wheel ahead of it. trail works out to 57. */
export const BIKE = { base: 1000, R: 340, head: rad(73), offset: 45, bb: [425, 272], teeth: [48, 18] };
BIKE.trail = (BIKE.R * Math.cos(BIKE.head) - BIKE.offset) / Math.sin(BIKE.head);
/** Turns a bicycle's own coordinates [forward from the back axle, left, up] into the scene's. at: where the back tire touches the road. heading, lean (positive to the left), in radians. */
export const bikeAt = ({ at = [0, 0, 0], heading = 0, lean = 0 }) => { const c = Math.cos(heading), s = Math.sin(heading), cl = Math.cos(lean), sl = Math.sin(lean); return ([x, y, z]) => { const Yy = y * cl + z * sl, Z = z * cl - y * sl; return [at[0] + x * c - Yy * s, at[1] + x * s + Yy * c, (at[2] ?? 0) + Z]; }; };
/** A whole bicycle, chain on its right side. at: where the back tire touches the road. heading, lean and steer are radians, positive to the left. turn: the angle of both wheels. pedal: the crank's (it follows turn). color: the frame. Every point of it can be found with bikeAt. */
export function bike(w, look, { at = [0, 0, 0], heading = 0, lean = 0, steer = 0, turn = 0, pedal = (turn * BIKE.teeth[1]) / BIKE.teeth[0], color = look.enamel, shadow = true, layer, alpha: al, mark = true }) {
  const put = bikeAt({ at, heading, lean }), B = BIKE, R = B.R - KIND.bike.sink, dirOf = (v) => sub3(put(v), put([0, 0, 0])), ch = Math.cos(B.head), sh = Math.sin(B.head), axis0 = [-ch, 0, sh], out = [sh, 0, ch], foot = add3([B.base, 0, R], out, -B.offset), up = (k) => add3(foot, axis0, k), L = layer ?? near(w, at), tube = (p, q, r, l, c = color) => bar(w, { from: put(p), to: put(q), r, color: c, gloss: 0.45, layer: L + l });
  const spin = (p) => { const d = sub3(p, foot), k = dot3(d, axis0), par = axis0.map((q) => q * k), per = sub3(d, par), x = cross(axis0, per), c = Math.cos(steer), s = Math.sin(steer); return [0, 1, 2].map((i) => foot[i] + par[i] + per[i] * c + x[i] * s); }, F = [B.base, 0, R], fHub = spin(F), fAxis = sub3(spin([B.base, 1, R]), fHub);
  if (shadow) { wheelShadow(w, look, { at: put([0, 0, R]), axis: dirOf([0, 1, 0]), kind: "bike", turn, ground: at[2] ?? 0 }); wheelShadow(w, look, { at: put(fHub), axis: dirOf(fAxis), kind: "bike", turn, ground: at[2] ?? 0 }); }
  const seatTop = [B.bb[0] - ch * 540, 0, B.bb[1] + sh * 540], head = [up(395), up(530)], bb = [B.bb[0], 0, B.bb[1]], side = dot3(dirOf([0, 1, 0]), w.eye) > 0 ? 1 : -1;
  wheel(w, look, { at: put([0, 0, R]), axis: dirOf([0, 1, 0]), kind: "bike", turn, layer: L, alpha: al, mark }); wheel(w, look, { at: put(fHub), axis: dirOf(fAxis), kind: "bike", turn, layer: L + 1, alpha: al, mark });
  for (const s of [-side, side]) { const l = s === side ? 3 : -3; tube([0, s * 58, R], add3(bb, [0, s * 30, 0]), 8, l); tube([0, s * 58, R], add3(seatTop, [0, s * 14, -18]), 7, l); const cr = spin(add3(up(380), [0, s * 45, 0])); tube(spin([B.base, s * 50, R]), cr, 10, l + 0.5); }
  tube(spin(add3(up(384), [0, -52, 0])), spin(add3(up(384), [0, 52, 0])), 12, 3.6); tube(bb, add3(head[0], axis0, 24), 17, 4); tube(add3(seatTop, [0, 0, -22]), add3(head[1], axis0, -24), 14, 4.1); tube(bb, seatTop, 15, 4.2); tube(head[0], head[1], 19, 4.3);
  tube(seatTop, add3(seatTop, [-ch, 0, sh], 130), 11, 4.4, look.steel); const sd = add3(seatTop, [-ch, 0, sh], 146), half = [[-128, 0], [-122, 46], [-98, 68], [-60, 64], [-18, 42], [32, 23], [92, 16], [134, 13], [146, 0]], rim = through([...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])], 3, true).reverse(), skirt = (k, z) => rim.map(([x, y]) => put(add3(sd, [x * k, y * (k > 0.98 ? 1 : 0.84), z - (k > 0.98 ? 10 * (1 - (Math.abs(y) / 68) ** 2) : 0)])));
  for (const s of [-side, side]) { const c = (z) => put(add3(sd, [-88, s * 40, z])); coil(w, look, { from: c(-50), to: c(-6), r: 13, turns: 3, thick: 5, layer: L + 4.5 }); tube(add3(sd, [-10, 0, -40]), add3(sd, [-88, s * 40, -50]), 4, 4.46, look.steel); }
  loft(w, { a: skirt(1, -8), b: skirt(0.96, 24), color: look.tan, gloss: 0.35, layer: L + 4.8, lines: false });
  const bar0 = spin(up(610)); tube(head[1], bar0, 11, 4.5, look.steel); for (const s of [-side, side]) { const l = s === side ? 4.9 : 4.55, q = [[0, 0, 0], [40, s * 60, 0], [30, s * 200, 10], [-110, s * 270, 14]].map((d) => spin(add3(up(610), d))); tube(q[0], q[1], 10, l, look.steel); tube(q[1], q[2], 10, l + 0.02, look.steel); tube(q[2], q[3], 10, l + 0.04, look.steel); tube(add3(q[2], sub3(q[3], q[2]), 0.45), q[3], 15, l + 0.06, look.tan); }
  const ringY = -44, R1 = sprocketR(B.teeth[0]), R2 = sprocketR(B.teeth[1]), c3 = put([bb[0], ringY, bb[2]]), ax = dirOf([0, 1, 0]), cl = side < 0 ? 5 : -4, link = chainPath([{ at: [bb[0], -bb[2]], r: R1 }, { at: [0, -R], r: R2 }]).map(([x, z]) => w.p(put([x, ringY, -z])));
  w.paint(put(bb), () => { const { g } = w; g.line([...link, link[0]], { stroke: look.edge, thick: 9 + 1.6 * g.px }).line([...link, link[0]], { stroke: shade(look.steel, -0.25), thick: 9 }); }, { layer: L + cl });
  turned(w, { at: c3, axis: ax, profile: [[R1 * 0.72, -2], [R1, -2], [R1, 2], [R1 * 0.72, 2], [R1 * 0.72, -2]], color: look.steel, layer: L + cl + 0.01, mark: mark && { turn: pedal, half: 0.09, bands: [0, 1, 2] } }); for (let i = 0; i < 5; i++) bar(w, { from: c3, to: spot(c3, R1 * 0.8, pedal + ((i + 0.5) / 5) * TAU, 0, ax), r: 6, color: look.steel, layer: L + cl + 0.005 });
  for (const s of [-side, side]) { const a = pedal + (s < 0 ? 0 : Math.PI), y = s * 62, p = spot(put([bb[0], y, bb[2]]), 170, a, 0, ax), l = s === side ? 5.4 : -5; bar(w, { from: put([bb[0], y, bb[2]]), to: p, r: 11, color: look.steel, layer: L + l }); const q = add3(p, ax, s * 60), f = dirOf([1, 0, 0]); loft(w, { a: [[-45, -40], [45, -40], [45, 40], [-45, 40]].map(([x, yy]) => add3(add3(add3(q, f, x), ax, yy), dirOf([0, 0, 1]), -9)), b: [[-45, -40], [45, -40], [45, 40], [-45, 40]].map(([x, yy]) => add3(add3(add3(q, f, x), ax, yy), dirOf([0, 0, 1]), 9)), color: look.rubber, layer: L + l + 0.05 }); }
  return w;
}
