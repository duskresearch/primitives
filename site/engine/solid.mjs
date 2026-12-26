// Solid objects in a parallel projection, drawn like the iris on the cover: flat planes of warm color,
// light from the upper left, a fine dark contour. Units are world units. x is right, y is away from you, z is up.
//
//   const w = space(g, { yaw: 25, pitch: 32 });      // degrees. pitch 90 looks straight down, 0 looks from the side
//   w.cylinder({ at: [0, 0, 0], r: 60, h: 20, color: look.brass });
//   w.box({ at: [0, 0, 20], size: [40, 30, 12], color: look.iron });
//   w.done();                                        // sorts everything by depth and paints it
//
// Every solid takes: at (center of its base), color, turn: [["x", 90], ["z", 20]] (degrees, applied in order, about its own origin),
// alpha, edge, width, layer (a number that beats depth: higher is painted later).
import { TAU, clamp, dist, gear as gearOutline, lerp, rad, range } from "./math.mjs";
import { alpha as see, mix, shade } from "./color.mjs";

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const unit3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mid3 = (pts) => { const s = [0, 0, 0]; for (const p of pts) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return s.map((v) => v / pts.length); };
const spin = { x: (p, c, s) => [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c], y: (p, c, s) => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c], z: (p, c, s) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]] };
/** Turn a point or direction by a list of [axis, degrees], in order. */
export const turned = (p, turn) => { for (const [ax, d] of turn) p = spin[ax](p, Math.cos(rad(d)), Math.sin(rad(d))); return p; };

export function space(g, o = {}) {
  const { yaw = 30, pitch = 32, at = [0, 0], scale = 1 } = o, look = g.look, ink = look.edge ?? look.ink;
  const ca = Math.cos(rad(yaw)), sa = Math.sin(rad(yaw)), se = Math.sin(rad(pitch)), ce = Math.cos(rad(pitch));
  const p = ([x, y, z = 0]) => [at[0] + scale * (x * ca - y * sa), at[1] - scale * ((x * sa + y * ca) * se + z * ce)];
  const depth = ([x, y, z = 0]) => (x * sa + y * ca) * ce - z * se;
  const eye = [-sa * ce, -ca * ce, se]; // toward the viewer
  const L0 = unit3(o.light ?? [-0.55, -0.5, 0.85]); // in view space, so a turning object catches the light
  const light = [L0[0] * ca + L0[1] * sa, -L0[0] * sa + L0[1] * ca, L0[2]];
  const half = unit3(add3(light, eye));
  const items = [];
  const push = (item) => { items.push(item); return w; };
  const tone = (n, color, gloss = 0) => { const k = dot3(n, light); return shade(color, lerp(-0.46, 0.2, clamp((k + 0.35) / 1.35)) + (gloss ? gloss * Math.max(0, dot3(n, half)) ** 18 : 0)); };
  const place = (o, axis) => {
    const turn = [...(axis === "x" ? [["y", 90]] : axis === "y" ? [["x", -90]] : []), ...(o.turn ?? [])], base = o.at ?? [0, 0, 0];
    return { pt: (q) => add3(turned(q, turn), base), dir: (n) => turned(n, turn) };
  };
  const contour = (o) => ({ stroke: o.edge === null ? undefined : o.edge ?? ink, width: o.width ?? 1 });

  const w = {
    p, depth, eye, light, tone, g,
    /** Is a face with this normal turned toward the viewer? */
    faces: (n) => dot3(n, eye) > 0,

    /** One flat polygon in space. Give `solid: true` to hide it when it faces away. */
    face(pts, o = {}) {
      const n = o.normal ?? unit3(cross(sub3(pts[1], pts[0]), sub3(pts[2], pts[0]))), front = dot3(n, eye) > 0;
      if (o.solid && !front) return w;
      const fill = o.fill ?? (o.flat ? o.color : tone(front ? n : n.map((v) => -v), o.color, o.gloss));
      return push({ d: o.depth ?? depth(mid3(pts)), layer: o.layer ?? 0, draw: () => g.poly(pts.map(p), { fill, ...contour(o), alpha: o.alpha }) });
    },

    /** A flat outline pushed up into a solid. shape is [[x,y],...]; holes is a list of outlines. smooth: true hides facet lines. */
    extrude({ shape, holes = [], h = 10, axis = "z", smooth = false, ...o }) {
      const T = place(o, axis), rings = [shape, ...holes].map((r, i) => { let area = 0; for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length]; area += a[0] * b[1] - b[0] * a[1]; } return (area > 0) === (i === 0) ? r : [...r].reverse(); });
      const up = T.dir([0, 0, 1]), topFront = dot3(up, eye) > 0.001, botFront = dot3(up, eye) < -0.001;
      const cap = (z) => rings.map((r) => r.map((q) => p(T.pt([q[0], q[1], z]))));
      const walls = [], edges = [];
      if (Math.abs(dot3(up, eye)) < 0.9995) for (const r of rings) {
        const N = r.length, ns = r.map((a, i) => { const b = r[(i + 1) % N]; return T.dir(unit3([b[1] - a[1], a[0] - b[0], 0])); }), vis = ns.map((n) => dot3(n, eye) > 0);
        for (let i = 0; i < N; i++) {
          const a = r[i], b = r[(i + 1) % N], j = (i + N - 1) % N;
          if (vis[i]) { const q = [T.pt([a[0], a[1], 0]), T.pt([b[0], b[1], 0]), T.pt([b[0], b[1], h]), T.pt([a[0], a[1], h])]; walls.push({ q, n: ns[i], d: depth(mid3(q)) }); }
          const sharp = dot3(ns[i], ns[j]) < (smooth ? 0.2 : 0.9);
          if ((vis[i] || vis[j]) && (vis[i] !== vis[j] || sharp)) edges.push({ a: T.pt([a[0], a[1], 0]), b: T.pt([a[0], a[1], h]), soft: vis[i] && vis[j] });
        }
      }
      walls.sort((a, b) => b.d - a.d);
      const C = contour(o), d = o.depth ?? depth(T.pt([mid3(shape.map((q) => [q[0], q[1], 0]))[0], mid3(shape.map((q) => [q[0], q[1], 0]))[1], h / 2]));
      return push({ d, layer: o.layer ?? 0, draw: () => g.with({ alpha: o.alpha }, () => {
        const base = topFront ? 0 : h;
        for (const m of walls) { const c = tone(m.n, o.side ?? o.color, o.gloss); g.poly(m.q.map(p), { fill: c, stroke: c, width: 0.7 }); }
        if (C.stroke) {
          if (walls.length) g.line(walls.map((m) => (base === 0 ? [m.q[0], m.q[1]] : [m.q[3], m.q[2]]).map(p)), C);
          g.line(edges.map((e) => [p(e.a), p(e.b)]), { ...C, width: C.width * 0.9 });
        }
        if (o.lines) { const m = walls.filter((_, i) => i % o.lines === 0); g.line(m.map((x) => [p(x.q[0]), p(x.q[3])]), { stroke: shade(o.side ?? o.color, -0.4), width: 0.7, alpha: 0.7 }); }
        if (topFront) g.poly(cap(h), { fill: o.top ?? tone(up, o.color, o.gloss), ...C, rule: "evenodd" });
        else if (botFront) g.poly(cap(0), { fill: o.top ?? tone(up.map((v) => -v), o.color, o.gloss), ...C, rule: "evenodd" });
        else if (C.stroke && walls.length) g.line(walls.map((m) => [m.q[3], m.q[2]].map(p)), C);
        if (o.rim && (topFront || botFront)) g.line([shape.map((q) => { const c = mid3(shape.map((v) => [v[0], v[1], 0])); return p(T.pt([lerp(c[0], q[0], 1 - o.rim), lerp(c[1], q[1], 1 - o.rim), topFront ? h : 0])); })].map((r) => [...r, r[0]]), { stroke: shade(o.color, 0.55), width: 0.9, alpha: 0.8 });
      }) });
    },
    box({ size: [x, y, z], center = true, ...o }) { const a = center ? [-x / 2, -y / 2] : [0, 0]; return w.extrude({ shape: [[a[0], a[1]], [a[0] + x, a[1]], [a[0] + x, a[1] + y], [a[0], a[1] + y]], h: z, ...o }); },
    /** inner makes it a ring or pipe. lines: 2 engraves every second facet, like a knurled edge. */
    cylinder({ r, h, inner = 0, n = 72, ...o }) { const c = (q) => range(n, (i) => [q * Math.cos((i / n) * TAU), q * Math.sin((i / n) * TAU)]); return w.extrude({ shape: c(r), holes: inner ? [c(inner)] : [], h, smooth: true, ...o }); },
    gear({ teeth, module = 6, h = 8, bore = 5, phase = 0, holes = [], ...o }) { return w.extrude({ shape: gearOutline(teeth, module, { phase }), holes: [...(bore ? [range(28, (i) => [bore * Math.cos((i / 28) * TAU), bore * Math.sin((i / 28) * TAU)])] : []), ...holes], h, ...o }); },

    /** A turned shape: profile is [[radius, z], ...] from bottom to top. open: true shows the inside (a cup, a bell, a nozzle). */
    lathe({ profile, n = 48, axis = "z", open = false, gloss = 0.25, ...o }) {
      // a small knob needs fewer facets than a big one. The number goes in steps, so that the light does not shimmer while the camera comes closer
      if (!o.creases) { let R = 0; for (const q of profile) if (q[0] > R) R = q[0]; const need = Math.max(12, ((R * scale) / g.px) * 0.9); n = Math.min(n, [12, 16, 24, 32, 48, 64, 96].find((k) => k >= need) ?? n); }
      const T = place(o, axis), quads = [], at = (i, k) => { const a = (k / n) * TAU, [r, z] = profile[i]; return T.pt([r * Math.cos(a), r * Math.sin(a), z]); };
      const front = profile.slice(1).map((q, i) => { const [r0, z0] = profile[i], [r1, z1] = q, l = Math.hypot(z1 - z0, r1 - r0) || 1; return range(n, (k) => { const a = ((k + 0.5) / n) * TAU, nn = T.dir([((z1 - z0) / l) * Math.cos(a), ((z1 - z0) / l) * Math.sin(a), -(r1 - r0) / l]); return { n: nn, f: dot3(nn, eye) }; }); });
      front.forEach((row, i) => row.forEach((c, k) => { const vis = c.f > 0; if (!vis && !open && !(o.alpha < 1)) return; const q = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)]; quads.push({ q: q.map(p), d: depth(mid3(q)), c: tone(vis ? c.n : c.n.map((v) => -v), vis ? o.color : o.inside ?? shade(o.color, -0.25), gloss), vis }); }));
      quads.sort((a, b) => (a.vis === b.vis ? b.d - a.d : a.vis ? 1 : -1));
      const sil = []; // silhouette: where a front-facing patch meets a back-facing one
      front.forEach((row, i) => row.forEach((c, k) => { const m = row[(k + 1) % n]; if (c.f > 0 !== m.f > 0) sil.push([p(at(i, k + 1)), p(at(i + 1, k + 1))]); if (i + 1 < front.length && c.f > 0 !== front[i + 1][k].f > 0) sil.push([p(at(i + 1, k)), p(at(i + 1, k + 1))]); }));
      const rims = [], ringAt = (i) => range(n + 1, (k) => p(at(i, k)));
      for (const i of [0, profile.length - 1]) if (profile[i][0] > 0.5) { const row = front[i ? front.length - 1 : 0]; if (open) rims.push(ringAt(i)); else row.forEach((c, k) => c.f > 0 && rims.push([p(at(i, k)), p(at(i, k + 1))])); }
      for (const i of o.creases ?? []) front[Math.min(i, front.length - 1)].forEach((c, k) => c.f > 0 && rims.push([p(at(i, k)), p(at(i, k + 1))]));
      const d = o.depth ?? depth(T.pt([0, 0, (profile[0][1] + profile.at(-1)[1]) / 2])), C = contour(o);
      return push({ d, layer: o.layer ?? 0, draw: () => g.with({ alpha: o.alpha }, () => { for (const m of quads) g.poly(m.q, { fill: m.c, stroke: m.c, width: 0.6 }); if (C.stroke) { g.line(sil, C); g.line(rims, { ...C, width: C.width * 0.9 }); } }) });
    },
    cone({ r, top = 0, h, ...o }) { return w.lathe({ profile: [[r, 0], [top, h]], ...o }); },

    sphere({ at = [0, 0, 0], r, color, gloss = 0.5, ...o }) {
      const c = p(at), R = r * scale, C = contour(o);
      return push({ d: o.depth ?? depth(at), layer: o.layer ?? 0, draw: () => {
        const hl = [c[0] - R * 0.36, c[1] - R * 0.42];
        g.circle(c, R, { fill: g.radial(c, R * 1.02, [[0, shade(color, 0.12 + gloss * 0.35)], [0.28, shade(color, 0.12)], [0.62, color], [0.9, shade(color, -0.3)], [1, shade(color, -0.22)]], hl), ...C, alpha: o.alpha });
      } });
    },

    /** Rope, wire, pipe or yarn through 3D points. Crossings sort themselves, so knots and coils read correctly. */
    tube({ points, r, color, closed = false, ...o }) {
      const pts = closed ? [...points, points[0]] : points, q = pts.map(p), R = r * scale, C = contour(o), N = q.length;
      // Every piece is cut at a slant where it meets the next, so the outline runs on around a bend: longer on the outside, shorter on the inside.
      const turn = q.map((c, i) => { const a = i ? q[i - 1] : closed && q[N - 2], b = i < N - 1 ? q[i + 1] : closed && q[1]; if (!a || !b) return 0; const t = Math.atan2((c[0] - a[0]) * (b[1] - c[1]) - (c[1] - a[1]) * (b[0] - c[0]), (c[0] - a[0]) * (b[0] - c[0]) + (c[1] - a[1]) * (b[1] - c[1])); return Math.tan(clamp(t, -1.2, 1.2) / 2); });
      for (let i = 1; i < N; i++) {
        const a = q[i - 1], b = q[i], L = dist(a, b) || 1e-6, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], e = Math.min(R * 0.5, 2 * g.px + L * 0.6), n = [-u[1], u[0]], s = (n[0] * -0.36 + n[1] * -0.933) * 1.07;
        const dir = unit3(sub3(pts[i], pts[i - 1])), across = unit3(cross(dir, eye)), lit = dot3(across, light) * (across[2] < 0 ? -1 : 1), lift = lerp(Math.abs(lit) / 2, Math.max(0, lit), Math.min(1, Math.abs(across[2]) / 0.3)); // no jump where the tube stands upright
        const cut = (side, bend, h) => clamp(-side * bend * h, -L * 0.5, e), over0 = i > 1 || closed ? 0.8 * g.px : 0, over1 = i < N - 1 || closed ? 0.8 * g.px : 0;
        const piece = (from, to, o0, o1) => { const at = (c, k, side, h, bend, o) => { const d = k * (cut(side, bend, Math.abs(h)) + o); return [c[0] + n[0] * h + u[0] * d, c[1] + n[1] * h + u[1] * d]; }, sf = Math.sign(from) || 1, st = Math.sign(to) || 1; return [at(a, -1, sf, from, turn[i - 1], o0), at(b, 1, sf, from, turn[i], o1), at(b, 1, st, to, turn[i], o1), at(a, -1, st, to, turn[i - 1], o0)]; };
        const body = shade(color, lerp(-0.16, 0.06, lift)), hi = shade(color, 0.32), mark = o.twist && i % o.twist === 0, rim = R + C.width * g.px;
        items.push({ d: depth(mid3([pts[i - 1], pts[i]])) + (o.nudge ?? 0), layer: o.layer ?? 0, draw: () => {
          if (C.stroke) g.poly(piece(-rim, rim, 0, 0), { fill: C.stroke, alpha: o.alpha });
          g.poly(piece(-R, R, over0, over1), { fill: body, alpha: o.alpha });
          g.poly(piece((s * 0.42 - 0.17) * R, (s * 0.42 + 0.17) * R, over0, over1), { fill: hi, alpha: (o.alpha ?? 1) * 0.8 });
          if (mark) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.line([[m[0] + n[0] * R * 0.92 + u[0] * R * 0.5, m[1] + n[1] * R * 0.92 + u[1] * R * 0.5], [m[0] - n[0] * R * 0.92 - u[0] * R * 0.5, m[1] - n[1] * R * 0.92 - u[1] * R * 0.5]], { stroke: C.stroke ?? ink, width: 0.9, alpha: 0.5 }); }
        } });
      }
      return w;
    },

    /** Lines, dots and labels that live in the space. They take a depth too, so solids can hide them (layer: 9 keeps them on top). */
    line(pts, o = {}) { const list = Array.isArray(pts[0][0]) ? pts : [pts]; return push({ d: o.depth ?? depth(mid3(list.flat())), layer: o.layer ?? 0, draw: () => g.line(list.map((l) => l.map(p)), o) }); },
    dot(at, r = 3, fill, o = {}) { return push({ d: depth(at), layer: o.layer ?? 9, draw: () => g.dot(p(at), r, fill, o) }); },
    label(text, at, o = {}) { return push({ d: -1e9, layer: o.layer ?? 99, draw: () => g.label(text, o.shift ? [p(at)[0] + o.shift[0] * g.px, p(at)[1] + o.shift[1] * g.px] : p(at), { ...o, to: o.to && p(o.to) }) }); },
    /** Paint anything flat at a depth: w.paint([x,y,z], () => g.circle(...)) */
    paint(at, draw, o = {}) { return push({ d: depth(at) + (o.nudge ?? 0), layer: o.layer ?? 0, draw }); },
    /** Draw with ordinary 2D calls on a plane in space: origin, and the directions of its x and y axes (unit vectors).
     *  A dial face: w.decal([0,0,10], [1,0,0], [0,-1,0], () => g.type("12", [0,-40], 12)) */
    decal(origin, u, v, draw, o = {}) {
      return push({ d: depth(origin) - 0.01 + (o.nudge ?? 0), layer: o.layer ?? 0, draw: () => {
        const a = p(origin), b = p(add3(origin, u)), c = p(add3(origin, v)), px = g.px, m = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]], area = Math.abs(m[0] * m[3] - m[1] * m[2]);
        if (area < 1e-4) return;
        g.ctx.save(); g.ctx.transform(...m, a[0], a[1]); g.px = px / Math.sqrt(area); draw(g); g.ctx.restore(); g.px = px;
      } });
    },
    /** Soft shadow on the ground plane z. */
    shadow([x, y, z = 0], rx, ry = rx, strength = 0.35) { return push({ d: 1e9, layer: -1, draw: () => { const c = p([x, y, z]); g.shadow(c, rx * scale, Math.max(1, ry * scale * se), strength); } }); },
    done() { items.sort((a, b) => a.layer - b.layer || b.d - a.d); for (const i of items) i.draw(); items.length = 0; return w; },
  };
  return w;
}
export { see, mix, shade };
