// A glider slides down a very gentle slope of air. The slope is as steep as the drag makes it, and from one kilometer up it reaches a whole circle of country.
import { TAU, clamp, hash, lerp, phase, polar, rad, range, spread, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cloud, glider, land, near, pose, push, tree } from "./parts.mjs";

// ---- The glide. Drag grows with speed squared, and the drag of making lift shrinks with speed squared. They are equal at the best speed.
const BEST = 40, VB = 100, WEIGHT = 92; // the length of the arrow for the glider's weight
const ratioAt = (v) => (2 * BEST) / ((v / VB) ** 2 + (VB / v) ** 2);
const noseAt = (v) => 8 * ((VB / v) ** 2 - 1) - (Math.atan(1 / ratioAt(v)) * 360) / TAU; // slower needs more tilt for the same lift
const slope = (s) => lerp(1 / ratioAt(s.v), 1 / 7, s.brake);

// ---- The country from above. One kilometer is 7.5 units, up as well as along, so 40 km is 300.
const KM = 7.5, C = [0, 96];
const PATCH = (() => { // fields: a big square of land split again and again, the way farms are
  const out = [], cut = (x, y, w, h, k, n) => { if (n === 0 || (n < 4 && hash(k, 3) < 0.2) || Math.max(w, h) < 5) return out.push([x, y, w, h, k]); const f = 0.34 + 0.32 * hash(k, 1); if (w * (0.7 + 0.6 * hash(k, 2)) > h) { cut(x, y, w * f, h, k * 2 + 1, n - 1); cut(x + w * f, y, w * (1 - f), h, k * 2 + 2, n - 1); } else { cut(x, y, w, h * f, k * 2 + 1, n - 1); cut(x, y + h * f, w, h * (1 - f), k * 2 + 2, n - 1); } };
  cut(-92, -92, 184, 184, 0, 9);
  const bend = (x, y) => { const a = 0.42, X = x + 2.2 * Math.sin(y * 0.09) + 1.4 * Math.sin(y * 0.21 + 1), Y = y + 2.4 * Math.sin(x * 0.08 + 2); return [X * Math.cos(a) - Y * Math.sin(a), X * Math.sin(a) + Y * Math.cos(a)]; };
  return out.map(([x, y, w, h, k]) => { const m = bend(x + w / 2, y + h / 2), d = Math.hypot(...m), side = (a, b) => range(3, (i) => bend(lerp(a[0], b[0], i / 3), lerp(a[1], b[1], i / 3))); return { p: [...side([x, y], [x + w, y]), ...side([x + w, y], [x + w, y + h]), ...side([x + w, y + h], [x, y + h]), ...side([x, y + h], [x, y])], d, c: Math.floor(hash(k, 9) * 6) }; }).filter((q) => q.d < 92);
})();
const RIVER = through([[-80, 40], [-52, 22], [-34, 24], [-20, 8], [-4, 13], [12, 2], [20, -14], [40, -16], [58, -34], [84, -38]], 90);
const WOODS = range(26, (i) => { const c = polar(12 + 66 * hash(i, 4), TAU * hash(i, 5)), r = 1.6 + 2.6 * hash(i, 6); return range(28, (k) => { const q = (k / 28) * TAU; return polar(r * (1 + 0.16 * Math.sin(3 * q + i) + 0.09 * Math.sin(5 * q + i * 2)), q, c); }); });
const TOWNS = [[7, 8], [-24, -26], [27, 25], [-13, 21], [30, -8], [-31, 6], [4, -30]].flatMap(([x, y], k) => range(k ? 16 : 26, (i) => polar(Math.sqrt(hash(i, k + 20)) * (k ? 1.9 : 2.8), i * 2.4, [x, y]))).filter((p) => RIVER.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.95));

/** Map symbols seen from above, nose to the left, about 2 across. */
const SIGN = {
  glider: [[[-0.5, 0], [-0.42, 0.045], [-0.12, 0.05], [-0.1, 1], [-0.02, 1], [0.03, 0.045], [0.36, 0.022], [0.37, 0.17], [0.44, 0.17], [0.47, 0]]],
  airliner: [[[-1, 0], [-0.93, 0.08], [-0.78, 0.115], [-0.22, 0.115], [0.3, 0.95], [0.43, 0.95], [0.16, 0.115], [0.6, 0.09], [0.82, 0.36], [0.94, 0.36], [0.86, 0.04], [0.96, 0]], [[-0.2, 0.3], [-0.2, 0.42], [0.1, 0.42], [0.1, 0.3]]],
  airplane: [[[-0.66, 0], [-0.62, 0.08], [-0.34, 0.11], [-0.3, 0.9], [-0.24, 0.96], [0.0, 0.94], [0.04, 0.1], [0.46, 0.045], [0.48, 0.34], [0.66, 0.32], [0.68, 0]]],
  wingsuit: [[[-0.72, 0], [-0.7, 0.07], [-0.63, 0.12], [-0.55, 0.12], [-0.49, 0.06], [-0.46, 0.16], [-0.5, 0.42], [-0.47, 0.78], [-0.37, 0.8], [-0.1, 0.36], [0.08, 0.19], [0.36, 0.25], [0.78, 0.42], [0.82, 0.3], [0.62, 0]]],
};
function sign(g, look, name, put, k) { const full = (h) => [...h, ...[...h].reverse().map(([x, y]) => [x, -y])]; const [a, ...more] = SIGN[name], P = (q) => put([q[0] * k, q[1] * k]); for (const m of more) g.poly([m.map(P), m.map(([x, y]) => P([x, -y]))], { fill: look.steel, stroke: look.edge, width: 1 }); g.poly(full(a).map(P), { fill: name === "wingsuit" ? look.dope : look.cream, stroke: look.edge, width: 1.3 }); }

const TREES = [[-1500, 430, 1], [-1390, 360, 0], [-1290, 400, 1], [-1130, 300, 0], [-500, 300, 0], [-425, 390, 0], [-330, 330, 1], [-170, 250, 1], [-60, 400, 0], [10, 455, 0], [130, 340, 1], [300, 400, 1], [430, 300, 0], [500, 370, 0], [640, 350, 1], [760, 470, 0], [840, 400, 0], [960, 330, 1], [1330, 380, 1], [1440, 450, 0], [1570, 400, 1]];
const TURF = 176, BED = range(61, (i) => { const x = -2400 + i * 80; return [x, TURF + 7 * Math.sin(x * 0.004) + 4 * Math.sin(x * 0.011 + 1)]; });
const SKY = { gx: 40, gy: -150, gs: 0.96, yaw: 27, vp: 27, map: 1, cone: 1, trail: 0 }, MAP = [-316, -206, 632, 500];
const FLY = { gx: -640, gy: 40, gs: 1, yaw: 0, vp: 11, field: 1, trail: 1600 };

export default {
  ask: "With no engine, how far can a glider go before it lands?",
  opening: { gx: 0, gy: 0, gs: 1, yaw: 0, vp: 11, v: VB, brake: 0, trail: 0, slide: 0, field: 0, map: 0, tilt: 27, cone: 0, dims: 0, old: 0, pull: 0, bucket: 0, pin: 0, others: 0, drag: 0 },
  frame: MAP, tall: [-250, -340, 500, 560],
  title: { set: SKY, frame: [-330, -290, 660, 500], tall: [-262, -330, 524, 560], room: [0.385, 0, 1.06, 1] },
  beats: [
    { say: "A glider has no engine, so in still air it is always coming down. This one sinks one meter while it flies 40 meters forward. Its glide ratio is 40.", at: "tl", set: { ...FLY, dims: 1 }, frame: [-880, -330, 1860, 720], tall: [-860, -1900, 1800, 2900] },
    { say: "Gravity slides it down the air like a sled down a hill.", size: "l", at: "tl", room: [0.3, 0.08, 1.03, 1], set: { gx: -40, yaw: 21, vp: 19, slide: 1, pull: 1 }, frame: [-202, -116, 345, 228], tall: [-160, -150, 290, 330] },
    { say: "What slows it down is drag, the push of the air against it. This glider weighs 400 kilograms, and the drag is only as strong as a bucket of water pulling on a rope.", at: "r", set: { gx: -40, yaw: 0, vp: 8, bucket: 1 }, frame: [108, -64, 204, 134], tall: [102, -80, 200, 200] },
    { say: "Now the pilot raises two flat blades out of the wings. They stand up in the wind, and the drag grows almost six times. The red arrows are drawn five times too long.", at: "bl", set: { gx: -40, yaw: 50, vp: 27, brake: 1, drag: 1 }, frame: [-112, -86, 204, 138], tall: [-90, -92, 170, 190] },
    { say: "The old slope is too gentle to beat that much drag. The glider has to come down one meter for every seven, and it lands much sooner.", at: "tl", set: { ...FLY, gx: -60, gy: 146, brake: 1, trail: 1500, old: 1 }, frame: [-560, -230, 1300, 560], tall: [-400, -860, 940, 1400] },
    { say: "With the blades put away, start one kilometer up in still air. The glider can reach any field inside this circle, 40 kilometers away on every side.", at: "l", set: { gx: C[0], gy: C[1] - KM * 0.77 - 1, gs: 0.05, yaw: 27, vp: 40, map: 1, tilt: 40, pin: 1 }, frame: [-314, -120, 628, 430], tall: [-300, -150, 600, 500] },
    { say: "From the same height an airliner with its engines off gets about 17 kilometers, a small airplane 9, a person in a wingsuit 3. The more the air drags on you for your weight, the steeper you come down.", at: "br", set: { gx: C[0], gy: C[1] - KM * 0.77 - 1, gs: 0.05, yaw: 27, vp: 40, map: 1, tilt: 40, others: 1 }, frame: [-170, 6, 340, 190], tall: [-142, -30, 284, 280] },
  ],
  play: { say: "Tip the glider by its tail. Nose down it flies faster, nose up it flies slower. Find the speed that reaches the edge of the circle. The height is drawn much too tall.", at: "tl", room: [0.2, 0.03, 1.02, 1], tallRoom: [0, 0.2, 1, 1], set: { ...SKY, others: 0, pin: 0, tilt: 27, gs: 1, v: 150 }, frame: [-330, -290, 660, 540], tall: [-262, -330, 524, 570] },
  handles: [{ key: "v", min: 65, max: 200, label: "Speed, in kilometers an hour", value: (s) => `${Math.round(s.v)} kilometers an hour. From one kilometer up it glides ${Math.round(ratioAt(s.v))} kilometers.`, from: 8, at: (s, env) => { const w = space(env, { yaw: s.yaw, pitch: s.vp, at: [s.gx, s.gy] }); return w.p(pose(w, { pitch: noseAt(s.v), scale: s.gs }).pt([197, 0, 5])); } }],
  strip: [0, 1, 5, 7],
  draw(g, s, env) {
    const { look } = env, k = slope(s), at = [s.gx, s.gy], w = space(g, { yaw: s.yaw, pitch: s.vp, at }), sin = Math.sin(rad(s.tilt));
    // ---- the country far below, bright inside the circle that can be reached and faded outside it
    const land1 = phase(s.map, 0.42, 1), low = 1 - phase(s.field, 0.2, 1);
    if (land1 > 0) {
      const down = (1 - land1) ** 1.6 * 820, L = space(g, { yaw: 0, pitch: s.tilt, at: [C[0], C[1] + down] }), P = ([x, y]) => L.p([x * KM, y * KM, 0]), reach = ratioAt(s.v), ring = (r, n = 120) => range(n, (i) => P(polar(r, (i / n) * TAU)));
      const tint = [look.grass, mix(look.grass, look.dope, 0.34), mix(look.grass, look.dope, 0.62), shade(look.grass, -0.14), mix(look.grass, look.steel, 0.3), mix(look.grass, look.cream, 0.4)];
      const country = (far) => {
        if (!far) g.poly(ring(reach + 2), { fill: tint[1] });
        const f = (c, d) => (far ? mix(c, look.ground, clamp(0.62 + (d - 34) * 0.0085, 0, 1)) : c), step = far ? 6 : 99;
        const lots = new Map(); for (const q of PATCH) { if (!far && q.d > reach + 16) continue; const b = Math.floor(q.d / step), key = q.c + "," + b; (lots.get(key) ?? lots.set(key, []).get(key)).push(q.p.map(P)); }
        for (const [key, list] of lots) { const [c, b] = key.split(",").map(Number), col = f(tint[c], b * step); g.poly(list, { fill: col, stroke: far ? shade(col, -0.06) : shade(tint[3], -0.28), width: far ? 0.7 : 0.8 }); }
        g.poly(WOODS.filter((q) => !far || Math.hypot(...q[0]) < 62).map((q) => q.map(P)), { fill: f(shade(mix(look.grass, look.steel, 0.55), -0.1), 48) });
        const r = RIVER.map(P); g.line(r, { stroke: f(shade(look.sea, -0.2), 52), thick: 8.4 }).line(r, { stroke: f(look.sea, 52), thick: 6.6 });
      };
      country(true);
      const R = ring(reach); g.poly(R.map(([x, y]) => [x + 3, y + 5]), { fill: look.shadow, alpha: 0.16 });
      g.with({ clip: R }, () => { country(false); for (const q of TOWNS) { const p = P(q); g.rect(p[0] - 1.7, p[1] - 1.5, 3.4, 2.8, { fill: look.cream, stroke: look.edge, width: 0.7 }); } });
      const names = [["airliner", 17, 0.16], ["airplane", 9, 0.3], ["wingsuit", 3, 0.42]], one = names.map((_, i) => phase(s.others, i * 0.24, 0.52 + i * 0.24));
      names.forEach(([, r], i) => { if (one[i] > 0.01) g.poly(ring(r * one[i]), { fill: look.cream, alpha: 0.34 * Math.min(1, one[i] * 4) }).poly(ring(r * one[i]), { stroke: look.edge, width: 1.3, alpha: Math.min(1, one[i] * 4) }); });
      const tight = P([names[1][1], 0])[0] - P([names[2][1], 0])[0] < 66 * g.px; names.forEach(([name, r], i) => { if (one[i] < 0.01) return; const a = Math.PI + [0.62, 0.5, -0.5][i], c = polar(r * one[i], a), z = [3.4, 2.5, 1.7][i] * Math.min(1, one[i] * 2); sign(g, look, name, ([x, y]) => P([c[0] - x * Math.cos(a) + y * Math.sin(a), c[1] - x * Math.sin(a) - y * Math.cos(a)]), z); const above = env.tall || (i && tight), q = P(above ? [0, -r * one[i]] : [r * one[i], 0]); g.label(`${r} km`, above ? [q[0], q[1] + (env.tall ? 17 : 11) * g.px] : [q[0] + 12 * g.px, q[1]], { size: above ? 15 : 19, bold: true, anchor: above ? "middle" : "start", color: look.edge, halo: true, alpha: phase(one[i], 0.8, 1) }); });
      if (s.cone > 0 || reach < BEST - 0.05) g.poly(ring(BEST), { stroke: look.edge, width: 1, dash: [5, 4], alpha: 0.75 });
      g.poly(R, { stroke: look.edge, width: 3.6 }).poly(R, { stroke: look.cream, width: 2 });
      // the cone of every way down
      if (s.cone > 0) { const rx = reach * KM, ry = rx * sin, c = [C[0], C[1] + down], a = Math.atan2((at[1] - c[1]) / ry, (at[0] - c[0]) / rx), d = Math.hypot((at[1] - c[1]) / ry, (at[0] - c[0]) / rx), show = s.cone * phase(d, 1.02, 1.6); if (d > 1.02) { const f = Math.acos(1 / d), e = (q) => [c[0] + rx * Math.cos(q), c[1] + ry * Math.sin(q)], arc = range(61, (i) => e(a + f + ((TAU - 2 * f) * i) / 60)), top = lerp(1, 0, s.cone), tip = [lerp(at[0], c[0], top), lerp(at[1], c[1], top)]; g.poly([tip, ...arc], { fill: g.linear(tip, [tip[0], c[1] + ry], [[0, look.cream + "b0"], [0.6, look.cream + "38"], [1, look.cream + "10"]]), alpha: show }).line([tip, arc[0]], { stroke: look.cream, width: 1.6, alpha: show }).line([tip, arc.at(-1)], { stroke: look.cream, width: 1.6, alpha: show }); } }
      if (s.pin > 0) { const o = P([0, 0]), t = L.p([0, 0, KM]), a = phase(s.pin, 0.4, 1), e = L.p([lerp(0, BEST * KM, a), 0, KM * (1 - a)]); g.line([t, e], { stroke: look.edge, width: 5 }).line([t, e], { stroke: look.cream, width: 2.8 }).line([o, t], { stroke: look.edge, width: 2.4 }); g.label("40 km", [lerp(o[0], e[0], 0.55), o[1] - 12 * g.px], { size: 17, bold: true, color: look.edge, halo: true, alpha: phase(s.pin, 0.8, 1) }).label("1 km up", [t[0] - 24 * g.px, t[1] - 16 * g.px], { size: 15, bold: true, anchor: "end", color: look.edge, halo: true, alpha: phase(s.pin, 0.8, 1) }); }
    }
    // ---- a meadow at true scale: 40 units is one meter for the glider, the fence and the trees
    if (low < 1) for (const [x, y, wide, seed] of env.tall ? [[330, -560, 330, 2], [-150, -800, 380, 6], [560, -1190, 620, 4], [-420, -1450, 700, 3]] : [[908, -440, 210, 2]]) cloud(g, look, [x, y - low ** 1.5 * 1900], wide, { seed }); // clouds come in from above, the ground from below
    if (low < 1) g.with({ at: [0, low ** 1.5 * 1450] }, () => {
      for (const [x, h, kind] of TREES) tree(g, look, [x, TURF + 6], h, { kind, tint: hash(x + 2000, 2) });
      land(g, look, BED, 5000, { step: 52, bands: 5, seed: 4 });
      const post = (i) => [-1450 + i * 112, TURF + 34 + 3 * spread(i, 3)], posts = range(28, post); // fence posts stand 1.2 meters tall
      for (const h of [40, 24]) g.line(posts.map(([x, y]) => [x, y - h]), { stroke: look.edge, width: 1 });
      for (const [x, y] of posts) g.poly([[x - 3.6, y], [x - 3.2, y - 48], [x, y - 51], [x + 3.4, y - 48], [x + 3.6, y]], { fill: look.wood, stroke: look.edge, width: 1 }).line([[x - 1.6, y - 1], [x - 1.4, y - 46]], { stroke: shade(look.wood, 0.4), width: 1 });
      // the sock that shows gliders the wind
      const x = 1150, y = TURF + 4, m = y - 236; g.line([[x, y], [x, m]], { stroke: look.edge, thick: 8 }).line([[x, y], [x, m]], { stroke: look.cream, thick: 5.4 }); range(5, (i) => { const e = (q, sd) => [x + 6 + q * 23, m + 8 + q * q * 2.6 + sd * lerp(15, 7, q / 5)]; g.poly([e(i, -1), e(i + 1, -1), e(i + 1, 1), e(i, 1)], { fill: i % 2 ? look.cream : look.dope, stroke: look.edge, width: 1.1 }); });
      const u = clamp((TURF - s.gy) / 400); g.with({ clip: [...BED, [2400, 900], [-2400, 900]] }, () => g.ellipse([s.gx + 30, TURF + 26], 200, 11 + 14 * u, { fill: look.shadow, alpha: 0.26 }));
    });
    // ---- the way it has come, and the level it started from
    const Q = pose(w, { pitch: noseAt(s.v) - s.brake * 6, scale: s.gs }), on = (x) => w.p([x, 0, x * k]);
    if (s.old > 0) { const x0 = 1500, a = on(x0), e = lerp(0, 2100, s.old); g.line([a, [a[0] - e, a[1] + e / BEST]], { stroke: look.edge, width: 3.4, alpha: 0.8 * Math.min(1, s.old * 5) }).line([a, [a[0] - e, a[1] + e / BEST]], { stroke: look.cream, width: 1.6, dash: [9, 5], alpha: Math.min(1, s.old * 5) }).label("1 in 40", [a[0] - 1490, a[1] + 1490 / BEST - 12 * g.px], { size: 17, bold: true, color: look.cream, alpha: phase(s.old, 0.7, 1) }).label("1 in 7", [on(275)[0], on(275)[1] + (env.tall ? 50 : 27) * g.px], { size: 17, bold: true, halo: true, alpha: phase(s.old, 0.7, 1) }); }
    if (s.trail > 1) { const a = on(150 * s.gs), b = on(Math.max(150, s.trail)); g.line([a, b], { stroke: look.edge, thick: 8, cap: "butt" }).line([a, b], { stroke: look.cream, thick: 5.6, cap: "butt" }); }
    if (s.dims > 0) { const b = on(1600), c = [lerp(b[0], at[0] - 150, phase(s.dims, 0, 0.7)), b[1]], a = phase(s.dims, 0.7, 1); g.line([b, c], { stroke: look.edge, width: 3.4, alpha: Math.min(1, s.dims * 4) * 0.8 }).line([b, c], { stroke: look.cream, width: 1.6, dash: [9, 5], alpha: Math.min(1, s.dims * 4) }); g.with({ alpha: a }, () => { const m = at[0] - 118; g.dim([at[0], TURF + 78], [b[0], TURF + 78], "40 m", { size: 19 }); g.line([[m, b[1]], [m, at[1]]], { stroke: look.edge, width: 5 }).line([[[m - 16, b[1]], [m + 16, b[1]]], [[m - 16, at[1]], [m + 16, at[1]]]], { stroke: look.edge, width: 1.6 }).label("1 m", [m, b[1] - 12 * g.px], { size: 19, bold: true }); }); }
    // ---- the slope of air as a slide, sinking one in forty
    if (s.slide > 0) { const far = lerp(900, -620, s.slide), e = (x, y) => w.p([x, y, x * k - 17]), lane = (y0, y1) => [e(900, y0), e(far, y0), e(far, y1), e(900, y1)]; range(6, (j) => { const y0 = -39 + j * 13, m = y0 + 6.5; g.poly(lane(y0, y0 + 13), { fill: j % 2 ? look.cream : look.haze }).line(range(24, (i) => 890 - i * 64 - hash(j, 6) * 60).filter((x) => x > far + 24).map((x) => [e(x, m), e(x - 24, m)]), { stroke: shade(j % 2 ? look.cream : look.haze, j % 2 ? -0.24 : 0.75), width: 1.6 }); }); g.line([[e(900, -39), e(far, -39)], [e(900, 39), e(far, 39)], [e(far, -39), e(far, 39)]], { stroke: look.edge, width: 1.3 }); g.ellipse(e(20, 0), 78, 10, { fill: look.shadow, alpha: 0.25 * s.slide }, 0.3); }
    // ---- gravity, and the bucket
    if (s.pull > 0) push(g, look, [at[0], at[1] + 6], [0, WEIGHT * s.pull], { thick: 13 });
    if (s.bucket > 0) {
      const a = Q.pt([199, 0, 5]), p = w.p(a), x = p[0] + 96, y = p[1] + 5, drop = lerp(-190, 46, phase(s.bucket, 0.1, 1)), b = [x + 8, y + drop], wheel = [x, y - 190 * (1 - phase(s.bucket, 0, 0.8))], r = 8;
      g.line([[wheel[0], wheel[1]], [wheel[0], wheel[1] - 400]], { stroke: look.edge, thick: 3 }).line([[wheel[0], wheel[1]], [wheel[0], wheel[1] - 400]], { stroke: look.steel, thick: 1.8 });
      g.with({ alpha: phase(s.bucket, 0.5, 0.75) }, () => g.cord([p, [wheel[0], wheel[1] - r]], 1.5, look.wood, { twist: 2.4 }));
      g.cord([[wheel[0] + r, wheel[1]], [wheel[0] + r, wheel[1] + drop - 14]], 1.5, look.wood, { twist: 2.4 });
      g.circle(wheel, r, { fill: look.dope, stroke: look.edge, width: 1.3 }).circle(wheel, r * 0.62, { stroke: shade(look.dope, -0.35), width: 1.2 }).circle(wheel, 2.1, { fill: look.steel, stroke: look.edge, width: 1 });
      const q = [wheel[0] + r, wheel[1] + drop], top = 13, low = 9.6, h = 25; g.line([[q[0] - top, q[1]], [q[0] - top * 0.55, q[1] - 12], [q[0], q[1] - 15], [q[0] + top * 0.55, q[1] - 12], [q[0] + top, q[1]]], { stroke: look.edge, width: 2, join: "round" });
      g.poly([[q[0] - top, q[1]], [q[0] - low, q[1] + h], ...range(9, (i) => [q[0] + low * -Math.cos((i / 8) * Math.PI), q[1] + h + 2.6 * Math.sin((i / 8) * Math.PI)]), [q[0] + top, q[1]]], { fill: g.linear([q[0] - top, 0], [q[0] + top, 0], [[0, shade(look.steel, 0.35)], [0.35, shade(look.steel, 0.1)], [1, shade(look.steel, -0.35)]]), stroke: look.edge, width: 1.4 }).line([[q[0] - top * 0.9, q[1] + 8], [q[0], q[1] + 11], [q[0] + top * 0.9, q[1] + 8]], { stroke: look.edge, width: 0.8, alpha: 0.6 });
      g.ellipse(q, top, 3.4, { fill: look.sea, stroke: look.edge, width: 1.4 }).ellipse([q[0] - 3, q[1] - 0.4], 5, 0.9, { fill: look.cream, alpha: 0.6 }); g.label("10 kg", [q[0], q[1] + h + 2.6 + 22 * g.px], { size: 19, bold: true, alpha: phase(s.bucket, 0.8, 1) });
    }
    // ---- the glider, and the air brakes in its wings
    if (near(env, at[0] - 330 * s.gs, at[1] - 230 * s.gs, at[0] + 330 * s.gs, at[1] + 230 * s.gs)) {
      const plates = (side) => { if (s.brake < 0.005) return; const x = (u) => 8 + 8 * u - 14 + 5, y = (u) => side * (9 + 290 * u), z = (u) => 11 + 15.2 * u + 2.6, h = 19 * s.brake, u0 = 0.2, u1 = 0.44, F = (u, q) => w.p(Q.pt([x(u), y(u), z(u) + q])), f = [F(u0, 0), F(u1, 0), F(u1, h), F(u0, h)]; g.poly([F(u0, 0), F(u1, 0), ...[u1, u0].map((u) => w.p(Q.pt([x(u) + 13 * s.brake, y(u), z(u) - 1.6])))], { fill: look.shadow, alpha: 0.3 }).poly(f, { fill: shade(look.dope, side < 0 ? 0.05 : -0.08), stroke: look.edge, width: 1.3 }); range(9, (i) => { const c = F(lerp(u0, u1, (i + 0.5) / 9), h * 0.5); g.circle(c, 2.2 * s.gs * s.brake, { fill: look.steel, stroke: look.edge, width: 0.8 }); }); g.line([F(u0, h), F(u1, h)], { stroke: look.edge, width: 2.6 }); };
      glider(w, look, { pitch: noseAt(s.v) - s.brake * 6, scale: s.gs }); w.done();
      // the drag, shared by the two wings and drawn five times as long as the arrow for the weight would make it
      if (s.drag > 0) for (const sd of [1, -1]) { const u = 0.32, a = w.p(Q.pt([8, sd * (9 + 290 * u), 24])), b = w.p(Q.pt([8 + ((5 * WEIGHT * k) / 2) * s.drag, sd * (9 + 290 * u), 24])); push(g, look, a, [b[0] - a[0], b[1] - a[1]], { thick: 7, color: look.stream }); }
      plates(1); plates(-1);
      if (env.hands) { const p = w.p(Q.pt([-80, 0, 0])); g.label(`${Math.round(s.v)} km/h`, [p[0] - 14 * g.px, p[1] + 26 * g.px], { size: 17, bold: true, anchor: "end", halo: true }).label(`${Math.round(ratioAt(s.v))} km`, [C[0], C[1] + ratioAt(s.v) * KM * sin - 10 * g.px], { size: 18, bold: true, color: look.edge, halo: true }); }
    }
  },
  notes: {
    answer: "In still air, about 40 kilometers for every kilometer of height, if it is a good one. That number is its glide ratio. A glider slides down a gentle slope of air, pulled along by gravity. Drag decides how steep the slope must be, so long thin wings and a smooth body carry it far before it lands.",
    meet: [
      ["Over the Atlantic", "In August 2001 an Air Transat jet with 306 people on board ran out of fuel. It glided about 120 kilometers and landed safely on an island in the Azores."],
      ["Race day", "Glider pilots fill tanks in the wings with water before a race. The extra weight makes them faster along the same slope, and they let the water out before landing."],
      ["Airbrakes at an airport", "The panels that pop up on an airliner's wings do the same job as a glider's. They add drag, so the airplane can come down more steeply without speeding up."],
    ],
    number: ["40 to 1", "Forty meters forward for each meter down, the glide of a good single-seat glider. The best ones pass 60."],
    wrong: ["A heavier glider cannot glide as far.", "In still air it goes as far. It flies faster down the same slope, so it lands in the same place, only sooner."],
    about: { name: "Lift-to-drag ratio", wiki: "https://en.wikipedia.org/wiki/Lift-to-drag_ratio" }, see: ["flight/thermal", "motion/terminal-velocity", "mechanics/inclined-plane", "animals/wingbeat"],
  },
};
