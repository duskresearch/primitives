import { TAU, clamp, lerp, mod, part, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { boat, flow, hull, lay, pose, push, sailAt, skin, stream, water, wing } from "./parts.mjs";
import { ends, patches, rig, shove } from "./_keel.mjs";

// The boat points left. The wind comes over its far side, 25 degrees off the bow, and pushes toward the reader. So the boat slips toward the reader and meets the water at a slant.
const WIND = 25, SLIP = 5, HULLONLY = 0.12, DRAWN = 7, CUT = -60, UP = 70, TRIM = { sheet: -16 };
/** How far off its bow the boat slides, in degrees. The sideways push is always the same, and hull and keel share it by their hold on the water. */
const slide = (drop) => (SLIP * (1 + HULLONLY)) / (clamp(drop) + HULLONLY);
// the push of the sail: square to the wind, tipped back a little by drag (one seventh)
const FORCE = [-Math.sin(rad(WIND)) + Math.cos(rad(WIND)) / 7, -Math.cos(rad(WIND)) - Math.sin(rad(WIND)) / 7];
const spin = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const kept = new Map(), keep = (k, f) => { if (!kept.has(k)) { if (kept.size > 40) kept.clear(); kept.set(k, f()); } return kept.get(k); };
/** Water past the keel, as points on the sea: [x, y]. */
const wet = () => keep("wet", () => { const f = flow({ at: [0, 0], chord: 69, alpha: DRAWN, thick: 0.12, camber: 0, sep: 0, wash: 1.5 }), W = ([X, Y]) => { const q = spin([X, -Y], rad(DRAWN)); return [q[0] - 1.3, q[1]]; }; return { air: lay(f.bands({ x0: -760, x1: 900, w: 9.5 }), W), shape: f.shape.map(W) }; });
/** Air past the sail, the other way up. */
const dry = () => keep("dry", () => { const e = sailAt(TRIM, 170), d = [e.leech[0] - e.luff[0], e.leech[1] - e.luff[1]], f = flow({ at: [0, 0], chord: Math.hypot(...d), alpha: WIND + (Math.atan2(d[1], d[0]) * 180) / Math.PI, thick: 0.02, camber: 0.11, sep: 0 }), W = (p) => { const q = spin(p, -rad(WIND)); return [q[0] + e.luff[0] + 0.3 * d[0], q[1] + e.luff[1] + 0.3 * d[1]]; }; return { air: lay(f.bands({ x0: -900, x1: 1000, w: 15 }), W), shape: f.shape.map(W) }; });
// the hull below the deck line, so it can be seen without its keel (the same lines as the field's boat)
const LINES = [[-174, 0.6, 37, 30], [-150, 10, 34, 3], [-105, 28, 30, -11], [-45, 43, 27, -18], [15, 48, 25, -19], [75, 44, 25, -14], [122, 36, 26, -5], [152, 30, 27, 5]];
const shell = (u, v) => { const n = 7, k = clamp(u) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i, r = [0, 1, 2, 3].map((j) => { const q = (m) => LINES[clamp(m, 0, n)][j]; return 0.5 * (2 * q(i) + (q(i + 1) - q(i - 1)) * f + (2 * q(i - 1) - 5 * q(i) + 4 * q(i + 1) - q(i + 2)) * f * f + (3 * q(i) - q(i - 1) - 3 * q(i + 1) + q(i + 2)) * f ** 3); }), sd = v < 0.5 ? -1 : 1, d = Math.abs(v - 0.5) * 2, [x, hw, t, b] = r, wl = Math.max(b, 0), z = d > 0.5 ? lerp(wl, t, (d - 0.5) * 2) : lerp(b, wl, d * 2), q = clamp((z - b) / (t - b || 1)); return [x, sd * Math.max(0, hw) * (1 - (1 - q) ** 2.4) ** 0.62, z]; };
const body = (look) => ({ S: shell, us: 30, vs: [0, 0.03, 0.09, 0.17, 0.25, 0.32, 0.4, 0.5, 0.6, 0.68, 0.75, 0.83, 0.91, 0.97, 1], color: (u, v) => { const d = Math.abs(v - 0.5) * 2; return d < 0.5 ? look.steel : d > 0.94 ? look.dope : look.cream; }, gloss: 0.3 });

export default {
  ask: "Why does a sailboat go forward when the wind pushes it sideways?",
  live: true, still: 0.5,
  opening: { yaw: -28, pitch: 9, drop: 1, front: 95, heel: 7, air: 0, shove: 0, pushes: 0, track: 0, tell: 0, tile: 0, flow: 0, cut: 0, lift: 0, apart: 0, squeeze: 0, small: 1, clear: 0, sea: 0 },
  frame: [-215, -170, 430, 310], tall: [-185, -330, 370, 480],
  title: { set: { pitch: 5, clear: 0.8 }, at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.33, 1, 1], frame: [-165, -270, 600, 395], tall: [-188, -492, 376, 616] },
  beats: [
    { say: "The wind bends along the sails and pushes back on them. That push goes mostly sideways, toward us, and only a little ahead.", at: "bl", flood: "sea", room: [0, 0, 1, 1], set: { sea: 1, yaw: -4, pitch: 42, air: 1, shove: 1, clear: 0.7 }, frame: [-430, -374, 880, 550], tall: [-205, -385, 400, 500], tallRoom: [0, 0.1, 1, 0.86] },
    { say: "Pull the keel up into the hull and nothing holds the boat. It still points ahead, but it slides off sideways, like a leaf on a pond.", at: "bl", flood: "sea", set: { sea: 1, yaw: -8, pitch: 42, air: 2, drop: 0, track: 1, tell: 1, clear: 0.7 }, frame: [-230, -370, 780, 450], tall: [-180, -375, 500, 480], tallRoom: [0, 0.1, 1, 0.84] },
    { say: "Lower it again, and the slide almost stops.", at: "bl", flood: "sea", set: { sea: 1, yaw: -12, pitch: 38, air: 2, track: 1, tell: 1, clear: 0.9 }, frame: [-205, -385, 640, 490], tall: [-184, -380, 430, 490], tallRoom: [0, 0.1, 1, 0.92] },
    { say: "It would take ten of these keels to cover the sails. One is enough.", size: "l", at: "tr", room: [0, 0.03, 0.56, 1], tallRoom: [0, 0.29, 1, 1], set: { yaw: 0, pitch: 4, heel: 0, air: 2, tile: 1, clear: 0.75 }, frame: [-205, -470, 410, 595], tall: [-195, -470, 390, 590] },
    { say: "Water is about 800 times as heavy as air, so even a small wing in it gets a strong push. The keel is that wing, and water runs past it on both sides.", at: "bl", flood: "sea", set: { sea: 1, yaw: -28, pitch: 23, heel: 0, air: 2, flow: 1, clear: 1 }, frame: [-95, -22, 205, 128], tall: [-80, -40, 170, 190] },
    { say: "Look down on it, cut through. The boat still slips a few degrees toward us, so the water meets the keel at a slant. The keel turns the water our way, and the water pushes back.", at: "br", flood: "sea", set: { sea: 1, yaw: 0, pitch: 80, front: 1500, heel: 0, air: 2, flow: 1, cut: 1, lift: 1, pushes: 1, small: 0.27, clear: 1 }, frame: [-85, -60, 180, 104], tall: [-60, -74, 126, 144], tallRoom: [0, 0.12, 1, 0.82] },
    { say: "So the boat has two wings. The sail on top bends the air one way, and the keel below bends the water the other way.", at: "bl", flood: "sea", set: { sea: 1, yaw: -20, pitch: 42, front: 1500, heel: 0, air: 2, flow: 1, cut: 1, lift: 1, apart: 1, pushes: 1, small: 0.45, clear: 1 }, frame: [-240, -255, 480, 420], tall: [-190, -290, 380, 500] },
    { say: "Their sideways pushes meet at the hull and cancel out. What is left points ahead, and the boat shoots off like a wet seed squeezed between two fingers.", at: "l", flood: "sea", set: { sea: 1, yaw: -20, pitch: 56, front: 1500, heel: 0, air: 2, track: 1, flow: 1, cut: 1, lift: 1, apart: 9, pushes: 1, squeeze: 1, small: 0.62, clear: 1 }, frame: [-232, -168, 400, 336], tall: [-212, -190, 372, 380], tallRoom: [0, 0.12, 1, 0.84] },
  ],
  play: { say: "Pull the keel up into the hull. Find the least keel that still holds the slide to 10 degrees.", at: "bl", flood: "sea", set: { sea: 1, yaw: -12, pitch: 38, drop: 1, front: 95, heel: 7, air: 2, pushes: 0, track: 1, tell: 1, flow: 0, cut: 0, lift: 0, apart: 9, squeeze: 1, small: 0.62, clear: 0.9 }, frame: [-230, -375, 740, 480], tall: [-184, -385, 430, 500], tallRoom: [0, 0.1, 1, 0.88] },
  handles: [{ key: "drop", min: 0, max: 1, label: "Keel, from up to down", from: 9, value: (s) => `${Math.round(clamp(s.drop) * 100)} percent of the keel is down, and the boat slides ${Math.round(slide(s.drop))} degrees off its course`, at: (s) => bulbAt(s) }],
  draw(g, s, env) {
    const { look, t, view, px } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), rise = (1 - clamp(s.drop)) * UP, sl = rad(slide(s.drop)), st = { heel: -s.heel, wind: -WIND + 5 * Math.sin(t * 4), ...TRIM };
    const Q = (z = 0) => pose(w, { at: [0, 0, z], roll: -s.heel }), gone = Math.max(0, s.apart - 1) * 160, kz = CUT - Math.min(1, s.apart) * 95 - gone, az = 170 + Math.min(1, s.apart) * 75, up = (d) => d / Math.max(0.12, Math.cos(rad(s.pitch))), step = s.apart > 1.5, onto = (z) => ([x, y]) => w.p([x, y, z]);
    const yellow = shade(look.dope, 0.02), bulb = (z) => ({ ...hull(look, [[-46, 0.4, -98 + z, -99 + z], [-34, 7, -91 + z, -107 + z], [-6, 10.5, -88 + z, -110 + z], [30, 8, -90 + z, -107 + z], [62, 0.5, -98 + z, -99 + z]], { nv: 18 }), color: shade(look.steel, -0.08), gloss: 0.5 });
    const line = (q) => { const a = w.p(q.pt([-400, 0, -9])), b = w.p(q.pt([400, 0, -9])), far = w.p(q.pt([0, 0, -4000])); return [a, b, [b[0] + 50, far[1]], [a[0] - 50, far[1]]]; };
    // hull, keel and rudder below the water. Lifting takes the upper part of the keel along and leaves the rest.
    const low = (z, a = 1) => {
      const q = Q(z), K = (o) => skin(g, look, q, { ...wing(look, { up: true, thick: 1.2, round: 0.02, color: yellow, ...o }), alpha: a });
      g.with({ clip: line(q) }, () => { if (s.lift < 0.002 || step) { skin(g, look, q, { ...bulb(rise), alpha: a }); K({ root: 82, tip: 58, span: -84, x: -34, sweep: 22, z: -14 + rise }); } else K({ root: 82, tip: 69, span: -46, x: -34, sweep: 12, z: -14, round: 0.001 }); });
      skin(g, look, q, { ...wing(look, { up: true, root: 32, tip: 22, span: -70, x: 112, sweep: 8, z: 2, hinge: [0, 1, 0.24], move: look.cream, color: yellow, round: 0.04 }), alpha: a }); skin(g, look, q, { ...body(look), alpha: a });
    };
    const stub = (a) => { const q = pose(w, { at: [0, 0, kz - CUT] }); skin(g, look, q, { ...bulb(0), alpha: a }); skin(g, look, q, { ...wing(look, { up: true, thick: 1.2, round: 0.02, color: yellow, root: 69, tip: 58, span: -38, x: -22, sweep: 10, z: CUT }), key: null, alpha: a }); };
    const wetO = { t, hot: -1, speed: 60, gap: 34, long: 14, weight: 0.42, colors: [mix(look.haze, look.sea, 0.25), look.cream] }, dryO = { t, speed: 170, gap: 74 };
    const wetAir = () => lay(ends(wet().air, -Infinity, s.flow < 0.999 ? lerp(300, 1500, s.flow) : Infinity, 120), onto(kz)), nearer = () => stream(g, look, wetAir().slice(3), { ...wetO, alpha: clamp(1 - (s.pitch - 60) / 15), colors: [...wetO.colors].reverse() }), dryAir = () => lay(ends(dry().air, s.air > 1 ? lerp(150, 2100, s.air - 1) : -Infinity, s.air < 1 ? lerp(150, 2100, s.air) : Infinity), onto(170)), blown = s.air > 0.01 && s.air < 1.99;

    water(w, look, { pitch: s.pitch, behind: (lerp(900 * Math.sin(rad(Math.min(s.pitch, 6))), 40 - view[1], part(s.sea, 0.24, 0.5)) + 1500 * part(s.sea, 0.5, 1)) / Math.sin(rad(s.pitch)), front: s.front, x0: view[0] - 90, x1: view[2] + 90, deep: 1100, t, veil: lerp(0.42, 0, s.clear), under: () => {
      if (s.flow > 0.01) stream(g, look, wetAir().slice(0, 3), wetO);
      if (s.lift > 0.002 && !step) stub(1); else low(0);
      if (s.flow > 0.01) stream(g, look, wetAir().slice(3), { ...wetO, colors: [...wetO.colors].reverse() });
    } });
    if (s.cut > 0.003) { // the surface clears, and only the cut keel and its water are left
      g.flood(g.linear([0, view[1]], [0, view[3]], [[0, shade(look.sea, 0.02)], [1, shade(look.sea, -0.22)]]), { alpha: s.cut });
      if (s.flow > 0.01) stream(g, look, wetAir(), wetO); { stub(1); const sh = wet().shape.map(onto(kz)); g.poly(sh, { fill: shade(look.dope, 0.12), stroke: look.edge, width: 1.8 }).hatch(sh, { gap: 3.4, stroke: look.wood, width: 0.9, alpha: 0.75 }); }
      if (s.lift >= 0.98 && !step) nearer();
    }
    // the track the boat leaves on the water, and the way it points
    if (s.track > 0.01) {
      const d = [Math.cos(sl), Math.sin(sl)], n = [-d[1], d[0]], T = (u, v) => w.p([d[0] * u + n[0] * v, d[1] * u + n[1] * v, 0]), wide = (u) => lerp(152 * Math.abs(Math.sin(sl)) + 26, 152 * Math.abs(Math.sin(sl)) + 62, clamp(u / 900)) * (1 + 0.035 * Math.sin(u * 0.031 - t * 1.6) + 0.025 * Math.sin(u * 0.013 - t)), L = 1500 * s.track, faint = clamp(s.track * 4), told = part(s.tell, 0.5, 1), us = range(41, (i) => (i / 40) * L), foam = [];
      g.poly([...us.map((u) => T(u, wide(u))), ...[...us].reverse().map((u) => T(u, -wide(u)))], { fill: look.haze, alpha: 0.5 * faint });
      for (let k = 0; k < 80; k++) { const v = ((k * 0.618) % 1) * 2 - 1, u = mod(k * 97 + t * 90, 1500), l = 26 + 40 * ((k * 0.37) % 1); if (u + l < L) foam.push([T(u, v * wide(u) * 0.94), T(u + l, v * wide(u + l) * 0.94)]); }
      g.line(foam, { stroke: look.cream, thick: 3, alpha: 0.85 * faint, cap: "round" }).line([us.map((u) => T(u, wide(u))), us.map((u) => T(u, -wide(u)))], { stroke: look.cream, thick: 3.6, alpha: 0.9 * faint });
      g.line([w.p([150, 0, 0]), w.p([1400, 0, 0])], { stroke: look.cream, width: 1.8, dash: [7, 6], alpha: 0.9 * told });
      const r = env.tall ? 205 : 390, A = (a, k = r) => w.p([k * Math.cos(a), k * Math.sin(a), 0]); g.line(range(25, (i) => A((sl * i) / 24)), { stroke: look.dope, width: 4.5, alpha: told, cap: "round" }); const m = w.p([r + (env.tall ? -4 : 20), Math.min(0, Math.tan(sl) * r - wide(r) / Math.cos(sl)) - 14, 0]); g.label(`${Math.round(slide(s.drop))}°`, [m[0], m[1] + 17 * px], { size: 22, bold: true, color: look.cream, alpha: told });
    }
    // everything over the water
    if (blown) stream(g, look, dryAir().slice(3), { ...dryO, hot: -1, colors: [look.cream, look.haze] });
    const bare = s.apart > 0.003 && s.lift > 0.003;
    if (!bare || !step) { const z = s.lift * 1300; if (s.lift < 0.98) { if (s.lift > 0.002) { low(z); if (s.cut > 0.003) nearer(); } boat(w, look, { ...st, at: [0, 0, z], show: "above" }); w.done(); } }
    if (blown) stream(g, look, dryAir().slice(0, 3), dryO);
    if (s.tile > 0.01) patches(g, w, look, st, s.tile);
    const F = 215 * s.small, vec = (a, v) => { const p = w.p(a), q = w.p([a[0] + v[0], a[1] + v[1], a[2] + v[2]]); return [p, [q[0] - p[0], q[1] - p[1]]]; }, k = s.squeeze, th = 17 * Math.max(0.3, s.small);
    // the two wings laid out one above the other, with the bare hull between them
    const sz = az + gone + up(900) * (1 - phase(s.apart, 0.35, 1));
    if (bare) {
      const hz = up(1000) * (1 - phase(s.apart, 0.1, 0.95)), q = pose(w, { at: [0, 0, hz], roll: -s.heel });
      skin(g, look, q, body(look)); const rim = [...range(31, (i) => shell(i / 30, 0)), ...range(31, (i) => shell(1 - i / 30, 1))].map((p) => w.p(q.pt(p))), bx = (e, z) => [[52, -21], [128, -19], [128, 19], [52, 21]].map(([x, y]) => w.p(q.pt([x + e * (x < 90 ? 1 : -1), y * (1 - e * 0.02), z])));
      g.poly(rim, { fill: w.tone(q.dir([0, 0, 1]), look.wood), stroke: look.edge, width: 1.6 }); g.with({ clip: rim }, () => g.line(range(17, (i) => [w.p(q.pt([-174, (i - 8) * 5.6, 27])), w.p(q.pt([152, (i - 8) * 5.6, 26]))]), { stroke: look.edge, width: 0.7, alpha: 0.45 })); g.poly(bx(0, 26), { fill: shade(look.wood, -0.4), stroke: look.edge, width: 1 }).with({ clip: bx(0, 26) }, () => g.poly(bx(2, 13), { fill: shade(look.wood, -0.18), stroke: look.edge, width: 0.8 })); g.poly(bx(0, 26), { stroke: look.edge, width: 1 });
      skin(g, look, q, hull(look, [[-78, 9, 27, 24], [-70, 17, 36, 22], [-30, 25, 42, 22], [20, 26, 42, 22], [44, 25, 41, 22], [48, 24, 38, 22]], { square: 0.42, nv: 28, nu: 20 })); g.line([0.42, 0.56, 0.7].map((u) => [w.p(q.pt([-70 + u * 118, -23.5, 33])), w.p(q.pt([-61 + u * 118, -23.8, 33]))]), { stroke: look.steel, thick: 4 }); const mast = w.p(q.pt([-36, 0, 42])); g.ellipse(mast, 5, 5 * Math.sin(rad(s.pitch)), { fill: shade(look.steel, 0.3), stroke: look.edge, width: 1.2 });
      const W = lay(dry().air, onto(sz)), n = dry().shape.length, mid = range(31, (i) => { const u = Math.round((i / 30) * (n >> 1)), p = dry().shape[u], r = dry().shape[n - 1 - u]; return [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; });
      stream(g, look, W.slice(3), { ...dryO, hot: -1, colors: [look.cream, look.haze] }); g.poly([...mid.map(onto(sz)), ...[...mid].reverse().map(onto(sz + 46))], { fill: shade(look.cream, 0.3), stroke: look.edge, width: 1.6 }).line(mid.map(onto(sz + 23)), { stroke: look.edge, width: 0.8, alpha: 0.35 }); stream(g, look, W.slice(0, 3), dryO);
    }
    // for the last screen the mast and sails come down and stand in the hull that is waiting for them
    if (bare && step && s.lift < 0.998) { const down = { ...st, at: [0, 0, up(760) * s.lift] }; g.with({ clip: rig(w, { ...down, heel: -s.heel }) }, () => { boat(w, look, { ...down, show: "above" }); w.done(); }); }
    // the pushes, all to one scale on each screen
    const side = -FORCE[1] * F, ahead = FORCE[0] * F;
    if (s.shove > 0.01) shove(g, look, ...vec([-14, -22, 190], [ahead * s.shove * 1.3, -side * s.shove * 1.3, 0]), { thick: 19 });
    if (s.pushes > 0.01 && s.cut > 0.003) {
      const tail = (a, b) => a.map((v, i) => lerp(v, b[i], k)), low_ = CUT - Math.min(1, s.apart) * 95, on = phase(s.pushes, 0.4, 1);
      if (s.apart > 0.003) push(g, look, ...vec(tail([-14, -22, k > 0 ? az : sz], [-10, 52 + side, 14]), [ahead * (1 - k) * on, -side * on, 0]), { thick: th, color: look.cream });
      push(g, look, ...vec(tail([-1, 0, low_], [-10, -52 - side, 14]), [0, side * phase(s.cut, 0.55, 1) * on, 0]), { thick: th, color: look.cream });
      if (k > 0.3) push(g, look, ...vec([-182, 0, 32], [ahead * phase(k, 0.45, 1) * on, 0, 0]), { thick: th, color: look.dope });
    }
  },
  notes: {
    answer: "The wind pushes a sail mostly sideways and a little ahead. Under the water the keel works as a second wing. As the boat slips a few degrees sideways, the keel turns the water, and the water pushes back. The two sideways pushes cancel, and the small part that points ahead drives the boat.",
    meet: [["Leeboards", "Flat-bottomed Dutch barges carry a big wooden board on each side. The crew lowers the one on the side away from the wind, and it does a keel's work. In shallow water they pull it up."], ["Surfboards and windsurfers", "The fin under the tail does the same job. Without it the board skids off sideways."], ["The winged keel", "In 1983 the yacht Australia II won the America's Cup with small wings on its keel. No boat had taken the cup from the Americans in 132 years."], ["Small dinghies", "Many have a flat board that slides down through a slot in the floor. On a beach it comes up, so the boat can land on the sand."]],
    number: ["800×", "How much heavier water is than air, liter for liter. It is why a keel can be so much smaller than a sail."],
    wrong: ["A keel is only there for its weight.", "The weight keeps the boat upright. The shape is a wing, and without it the boat would slide sideways as fast as it goes ahead."],
    about: { name: "Keel", wiki: "https://en.wikipedia.org/wiki/Keel" }, see: ["flight/airfoil", "flight/heeling-and-righting", "flight/tacking"],
  },
};
/** Where the hand holds the keel: the middle of its lead bulb. */
function bulbAt(s) { const w = space({ look: { edge: "#000" }, env: { view: [0, 0, 1, 1] } }, { yaw: s.yaw, pitch: s.pitch }); return w.p(pose(w, { roll: -s.heel }).pt([8, 0, -99 + (1 - s.drop) * UP])); }
