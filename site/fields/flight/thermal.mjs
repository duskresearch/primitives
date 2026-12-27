// A column of warm air, cut open. The air in it climbs faster than the glider sinks, as long as the glider circles near the middle.
import { TAU, clamp, hash, lerp, mod, phase, range, solve, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cloud, glider, land, near, pose, push, stream, tree } from "./parts.mjs";

// ---- One unit is one meter here. The air climbs 4 meters a second in the middle and not at all 200 meters out.
const WIDE = 200, BASE = 1250, BEST = 40;
const lift = (r) => { const q = (r / WIDE) ** 2; return 4 * (1 - q) * Math.exp(-q); };
/** A glider circling at radius r: how far it leans, how fast it flies, how fast it sinks through the air, and what is left over. 23 m/s and 0.65 m/s are its speed and sink flying straight. */
function circling(r) { const sin = Math.min(0.985, (23 * 23) / 9.81 / r), load = 1 / Math.sqrt(1 - sin * sin), sink = 0.65 * load ** 1.5; return { bank: (Math.asin(sin) * 360) / TAU, v: 23 * Math.sqrt(load), sink, net: lift(r) - sink }; }
const RINGS = [0, 1, 2, 3].map((v) => (v ? solve((r) => lift(r) - v, 0, WIDE) : WIDE));
const wideAt = (z, zt, dome) => { const h = Math.min(190, zt * 0.92), k = z > zt - h ? Math.sqrt(Math.max(0, 1 - ((z - zt + h) / h) ** 2)) : 1; return (WIDE + 28 * Math.exp(-z / 45)) * lerp(1, k * phase(zt, 0, 30), dome); };
// The way across the country: up in tight circles, then straight on, sinking one meter in forty.
const NEXT = -1500, UP = circling(80), RISE = (UP.net * TAU * 80) / UP.v; // meters gained in each turn
const coil = (x, z0, z1) => { const n = Math.max(1, Math.round((z1 - z0) / RISE)); return range(n * 28 + 1, (i) => { const a = -TAU / 4 - (i / 28) * TAU; return [x + 80 * Math.cos(a), 80 * Math.sin(a), lerp(z0, z1, i / (n * 28))]; }); };
const TOP = 1180, drop = -NEXT / BEST, CLIMB = coil(0, 330, TOP), AHEAD = [...coil(NEXT, TOP - drop, TOP), ...coil(2 * NEXT, TOP - drop, TOP)];
const FIELDS = [0, NEXT, 2 * NEXT], WOOD = range(620, (i) => { const x = lerp(-5000, 1100, (i + hash(i, 1)) / 620), y = lerp(-330, 330, hash(i, 2)); return [x, y, 20 + 13 * hash(i, 3), hash(i, 4) < 0.55 ? 1 : 0, hash(i, 5)]; }).filter(([x, y]) => FIELDS.every((c) => Math.abs(x - c - y * 0.35) > 318 || Math.abs(y) > 258)).sort((a, b) => b[1] - a[1]);

const angle = (s, t) => (mod(t * 0.8 + Math.PI, TAU) - Math.PI) * s.c;
export default {
  ask: "How does a glider climb for hours without an engine?",
  live: true, still: 0.35,
  opening: { pitch: 15, zt: 1400, zc: 1400, zg: 900, r: 80, c: 1, gs: 0.27, tip: 0, secs: 0, free: 0, heat: 0, sun: 0, sum: 0, leg: 0, route: 0, more: 0, nudge: 0, az: -90, dome: 0, sky: 1 },
  frame: [-420, -300, 840, 540], tall: [-300, -420, 600, 700],
  title: { set: { az: 76, zc: 790, zg: 985, secs: 62, gs: 0.42 }, frame: [-330, -1390, 660, 690], tall: [-300, -1440, 600, 800], room: [0.36, 0, 1, 1] },
  beats: [
    { say: "The sun warms a dark, plowed field faster than the woods around it. The field warms the air that lies on it.", at: "tr", set: { pitch: 24, zt: 46, dome: 1, sky: 0, sun: 1, heat: 1, zg: 1000, gs: 0.05 }, frame: [-410, -290, 820, 470], tall: [-240, -690, 480, 850] },
    { say: "Air swells as it warms, so it gets lighter than the cool air next to it. It bulges, lets go of the ground and rises in a column as wide as a few soccer fields. That is a thermal.", at: "tr", room: [-0.05, 0.03, 0.57, 1.02], set: { pitch: 20, zt: 460, dome: 1, sky: 0, sun: 1, zg: 1000, gs: 0.05 }, frame: [-360, -480, 720, 640], tall: [-270, -790, 540, 940] },
    { say: "A glider flies past the edge. The wing over the thermal gets pushed up first. The pilot feels the glider tip and turns toward the wing that rose.", at: "r", set: { pitch: 13, zc: 790, zg: 868, c: 0, az: 0, r: 215, gs: 0.55, tip: 1, nudge: 1 }, frame: [-90, -945, 500, 290], tall: [30, -1010, 350, 400] },
    { say: "Flying straight, it would be out the other side in 20 seconds. So it circles. The air rises fastest in the middle and not at all at the rim.", at: "l", set: { pitch: 62, zt: 851, zc: 850, sky: 0, zg: 875, r: 80, secs: 18, gs: 0.36 }, frame: [-225, -610, 450, 390], tall: [-215, -640, 430, 480] },
    { say: "Here the air climbs three meters every second, and the glider sinks one meter through it. That leaves two. It is like walking down an escalator that goes up faster than you walk.", at: "r", set: { pitch: 14, zc: 740, zg: 880, c: 0, gs: 0.44, sum: 1 }, frame: [-214, -970, 425, 265], tall: [-190, -985, 330, 350] },
    { say: "Air cools as it climbs. Up here it is so cool that the water in it turns into tiny drops, and a cloud begins, flat at the bottom. Glider pilots look for clouds like this one.", at: "tl", set: { pitch: 9, zc: 960, zg: 1120, secs: 50, gs: 0.4 }, frame: [-420, -1470, 840, 580], tall: [-340, -1545, 680, 1190] },
    { say: "The climb ends at the cloud. The pilot flies straight on to the next one, sinking all the way, and there the glider goes around and up again.", at: "bl", room: [0, 0, 1, 1], set: { pitch: 9, zc: 830, zg: TOP, c: 0, gs: 0.8, leg: 0.8, route: 1, more: 1 }, frame: [-1270, -1640, 1660, 1090], tall: [-640, -1760, 880, 1420] },
    { say: "The sun lifts the air, and the air lifts the glider.", size: "l", at: "tl", set: { pitch: 9, zc: 280, zg: TOP, c: 0, sun: 1, gs: 1, leg: 1, route: 1, more: 1 }, frame: [-2130, -1720, 2660, 1840], tall: [-860, -1990, 1200, 2130] },
  ],
  play: { say: "Pull the circle wider or tighter, and find the one that climbs fastest. Far out the air is weak. Close in, the glider leans so far that it sinks.", at: "l", set: { pitch: 34, zc: 760, zg: 850, secs: 40, free: 1, r: 118, c: 1, gs: 0.36, leg: 0, route: 0, more: 0, sum: 0, sun: 0 }, frame: [-245, -965, 490, 480], tall: [-225, -1000, 450, 580] },
  handles: [{ key: "r", min: 57, max: 200, label: "Size of the circle, in meters from the middle", from: 9, value: (s) => { const c = circling(s.r); return `${Math.round(s.r)} meters from the middle, leaning ${Math.round(c.bank)} degrees, ${c.net < 0 ? "sinking" : "climbing"} ${Math.abs(c.net).toFixed(1)} meters each second`; }, at: (s, env) => space(env, { yaw: 0, pitch: s.pitch }).p([s.r, 0, s.zc]) }],
  strip: [0, 2, 4, 8],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, w = space(g, { yaw: 0, pitch: s.pitch }), p = w.p, warm = [mix(look.dope, look.cream, 0.28), look.cream], fly = circling(s.r);
    // ---- the country: a strip of farmland, cut along the front
    const G = p([0, -330, 0])[1], horizon = p([0, 330, 0])[1];
    if (env.view[3] > horizon - 60 || s.sun > 0) {
      g.poly([[-6400, horizon], [2600, horizon], [2600, G + 2], [-6400, G + 2]], { fill: mix(look.grass, look.dope, 0.2), stroke: look.edge, width: 1.2 });
      for (const [i, y] of [-250, -120, 60, 190].entries()) { const q = (k) => range(41, (j) => p([lerp(-6400, 2600, j / 40), y + k * 55 + 22 * Math.sin(j * 1.3 + i), 0])); g.poly([...q(0), ...q(1).reverse()], { fill: mix(look.grass, look.dope, 0.42), alpha: 0.6 }); }
      for (const c of FIELDS) {
        const f = (x, y) => p([c + x + y * 0.35, y, 0]), soil = mix(mix(look.wood, look.edge, 0.42), look.stream, 0.2 * s.heat); if (!near(env, f(-420, 0)[0], horizon, f(420, 0)[0], G)) continue;
        g.poly([f(-290, -235), f(290, -235), f(290, 235), f(-290, 235)], { fill: soil, stroke: look.edge, width: 1.3 });
        g.line(range(30, (i) => { const x = -281 + i * 19.4; return [f(x, -233), f(x, 233)]; }), { stroke: shade(soil, 0.28), width: 1.4, alpha: 0.75 }).line(range(30, (i) => { const x = -277 + i * 19.4; return [f(x, -233), f(x, 233)]; }), { stroke: shade(soil, -0.35), width: 1.4, alpha: 0.7 });
      }
      // sunlight from the upper left. Each beam comes down onto the field and ends at its edge
      if (s.sun > 0) for (const c of FIELDS) {
        const f = (x, y) => p([c + x + y * 0.35, y, 0]), rim = [f(-290, -235), f(290, -235), f(290, 235)], far = ([x, y]) => 0.775 * x - 0.632 * y, S = rim.map(far); if (!near(env, rim[0][0] - 900, horizon, rim[2][0], G)) continue;
        const end = (v) => { const j = v < S[1] ? 0 : 1, u = clamp((v - S[j]) / (S[j + 1] - S[j])); return [lerp(rim[j][0], rim[j + 1][0], u), lerp(rim[j][1], rim[j + 1][1], u)]; }, back = ([x, y], d) => [x - 0.632 * d, y - 0.775 * d], n = 5, wide = (S[2] - S[0]) / n;
        range(n, (i) => { const k = phase(s.sun, i * 0.1, 0.6 + i * 0.1), v0 = S[0] + wide * (i + 0.12), v1 = v0 + wide * 0.62, a = end(v0), b = end(v1), up = 1500 * (1 - k), low = [a, ...(v0 < S[1] && v1 > S[1] ? [rim[1]] : []), b]; if (k <= 0) return;
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.poly([back(a, 4200 + up), ...low.map((q) => back(q, up)), back(b, 4200 + up)], { fill: g.linear(back(m, 1900 + up), back(m, up), [[0, alpha(look.cream, 0)], [0.73, alpha(look.cream, [0.34, 0.3, 0.2, 0.05, 0][i])], [0.85, alpha(look.cream, 0.42)], [1, alpha(look.cream, 0.36 * k ** 5)]]) }); });
      }
      for (const [x, y, h, kind, tint] of WOOD) { const q = p([x, y, 0]); if (y > -60 && near(env, q[0] - 50, q[1] - 70, q[0] + 50, q[1] + 10)) tree(g, look, q, h * 1.5, { kind, tint }); }
      land(g, look, [[-6400, G], [2600, G]], G + 1700, { bands: 5, step: 46, color: mix(look.wood, look.grass, 0.45), seed: 3 });
    }
    // ---- a column of rising air: its far wall, its floor where it is cut, and its near wall
    const column = (x, zt, zc) => {
      if (zt < 1 || !near(env, x - 270, -1e5, x + 270, 1e5)) return;
      const top = Math.min(zt, BASE + 30), wall = (a, z) => { const r = wideAt(Math.max(0, z), zt, s.dome); return p([x + r * Math.cos(a), r * Math.sin(a), z]); };
      const side = (sd, lo, hi, dim, hot, inner = sd < 0) => { const back = sd < 0 && !inner, ridge = back ? 0 : lerp(1, clamp((zt - 60) / 150), s.dome);
        if (hi - lo < 0.5) return; const zs = [...(lo === 0 && !back ? [-60] : []), ...range(49, (i) => lerp(lo, hi, Math.sin((i / 48) * TAU / 4)))], T = [...(back ? [-20] : []), ...zs], e = (u) => zs.map((z) => wall(Math.PI + sd * u * Math.PI, z));
        const wide = (u) => { const a = Math.PI + sd * u * Math.PI, r = wideAt(0, zt, s.dome) * 1.08; return back ? [p([x + r * Math.cos(a), r * Math.sin(a), 0]), ...e(u)] : e(u); };
        const arc = (z) => range(37, (i) => wall(Math.PI + sd * (i / 36) * Math.PI, z)), lines = [e(0), e(1)].map((l) => (lo === 0 && !back ? l.slice(1) : l)), o = [...lines[0], ...arc(hi), ...[...lines[1]].reverse(), ...arc(lo).reverse()];
        g.with({ clip: o }, () => stream(g, look, range(6, (j) => ({ a: wide(j / 6), b: wide((j + 1) / 6), c: wide((j + 0.5) / 6), T })), { t, hot, speed: 74, gap: 92, long: 32, weight: 1.5, colors: warm.map((c) => shade(c, dim)), marks: 1 }));
        const x0 = x - WIDE, x1 = x + WIDE, E = (k) => alpha(inner ? shade(mix(look.stream, look.wood, 0.45), -0.3) : shade(look.wood, -0.5), k); g.poly(o, { fill: g.linear([x0, 0], [x1, 0], !inner ? [[0, E(0.14)], [0.2, E(0)], [0.62, E(0.02)], [1, E(0.44)]] : [[0, E(0.66)], [0.3, E(0.4)], [0.72, E(0.2)], [1, E(0.34)]]) }); if (ridge > 0) g.line(lines, { stroke: look.edge, width: 1.5, alpha: ridge }); if (lo === 0) g.line(arc(0), { stroke: look.edge, width: 1.5 });
      };
      if (zc < top) side(-1, zc, top, -0.05, 3);
      else if (s.dome > 0.02) side(-1, 0, top, 0, -1, false); // the far side of the dome shows over the top
      side(1, 0, Math.min(zc, top), 0, 2);
      if (zc < top) {
        const ring = (r) => range(73, (i) => p([x + r * Math.cos((i / 72) * TAU), r * Math.sin((i / 72) * TAU), zc])), tint = [look.cream, mix(look.cream, look.dope, 0.6), mix(look.dope, look.stream, 0.42), look.stream], k = wideAt(zc, zt, s.dome) / WIDE;
        RINGS.forEach((r, i) => g.poly(ring(r * k), { fill: tint[i], stroke: look.edge, width: i ? 0.8 : 1.5 }));
      }
      };
    const more = 1400 * phase(s.more, 0.1, 0.8); if (more > 1) for (const x of [2 * NEXT, NEXT]) column(x, more, s.zc);
    column(0, s.zt, s.zc);
    if (env.view[3] > horizon - 60) for (const [x, y, h, kind, tint] of WOOD) { const q = p([x, y, 0]); if (y <= -60 && near(env, q[0] - 50, q[1] - 70, q[0] + 50, q[1] + 10)) tree(g, look, q, h * 1.5, { kind, tint }); }
    // ---- clouds where the air has cooled enough
    const up = p([0, 0, BASE]); if (s.sky > 0) cloud(g, look, [up[0], up[1] + 14 - (1 - s.sky) ** 1.4 * 1500], 700, { seed: 4 });
    if (s.more > 0) [[NEXT, 780, 6], [2 * NEXT, 700, 9]].forEach(([x, k, seed], i) => { const q = p([x, 0, BASE]), m = phase(s.more, 0.35 + 0.1 * i, 1); if (m > 0) cloud(g, look, [q[0], q[1] + 14], k * m, { seed }); });
    // ---- where the glider is, and the way it came
    const turn = angle(s, t), a = (s.az * TAU) / 360 - turn, z = s.zg + s.free * fly.net * s.secs, home = [s.r * Math.cos(a), s.r * Math.sin(a), z], k = s.leg, way = env.tall ? 0.33 : 0.52, at = [lerp(home[0], NEXT * way, k), lerp(home[1], -80, k), lerp(z, TOP - drop * way * k, k)];
    const cord = (pts, o = {}) => g.line(pts, { stroke: look.cream, width: 5.2 * (o.k ?? 1), alpha: o.alpha }).line(pts, { stroke: look.steel, width: 3 * (o.k ?? 1), alpha: o.alpha });
    if (s.route > 0) { // solid behind the glider, dashed ahead of it
      const top = CLIMB.at(-1), all = [...CLIMB, ...range(200, (i) => [lerp(top[0], at[0], (i + 1) / 200), lerp(top[1], at[1], (i + 1) / 200), lerp(top[2], at[2], (i + 1) / 200)])], next = [at, ...AHEAD].map(p), a = phase(s.route, 0.55, 1);
      cord(all.slice(0, Math.max(2, Math.floor(all.length * s.route))).map(p), { k: 0.62 }); if (a > 0) g.line(next, { stroke: look.steel, width: 2, dash: [7, 6], alpha: 0.8 * a });
    }
    if (s.free > 0) { const c = range(91, (i) => p([s.r * Math.cos((i / 90) * TAU), s.r * Math.sin((i / 90) * TAU), s.zc])); g.line(c, { stroke: look.edge, width: 1.6, dash: [5, 4], alpha: s.free }); }
    if (s.secs > 0.5) {
      const turns = (s.secs * fly.v) / s.r, n = Math.max(24, Math.ceil(turns * 9)), pts = range(n + 1, (i) => { const u = i / n, b = a + u * turns; return [s.r * Math.cos(b), s.r * Math.sin(b), z - fly.net * s.secs * u]; });
      for (const far of [true, false]) { const runs = []; let run = null; for (let i = 0; i < n; i++) { if ((pts[i][1] + pts[i + 1][1] > 0) === far) { if (!run) runs.push((run = [p(pts[i])])); run.push(p(pts[i + 1])); } else run = null; } if (runs.length) cord(runs); } // the far half of every turn, then the near half
    }
    if (s.free > 0.02) { const m = s.zc, q = p([0, 0, m]), len = (p([0, 0, m + fly.net * s.secs])[1] - q[1]) * s.free, on = (r, a) => p([r * Math.sin(a), -r * Math.cos(a), m]), show = phase(s.free, 0.6, 1), mid = p([0, -(WIDE + RINGS[1]) / 2 + 3, m]); push(g, look, q, [0, len], { thick: 13, color: look.edge }); if (s.r > 145) g.poly([...range(13, (i) => on(196, lerp(-0.4, 0.4, i / 12))), ...range(13, (i) => on(RINGS[1] + 4, lerp(0.4, -0.4, i / 12)))], { fill: look.cream, alpha: show }); g.label(`${Math.abs(fly.net) < 0.05 ? "" : fly.net < 0 ? "−" : "+"}${Math.abs(fly.net).toFixed(1)} m a second`, [mid[0], mid[1] + (env.tall ? 0.5 : 5) * g.px], { size: env.tall ? 15 : 20, bold: true, color: look.ink, alpha: show }); }
    if (s.nudge > 0) for (const x of [175, 145, 115, 85]) { const q = p([x, -6, s.zc]), v = p([x, -6, s.zc + lift(x) * 21]); push(g, look, q, [0, (v[1] - q[1]) * s.nudge], { thick: 7, color: look.stream }); }
    const Z = s.zc, gone = clamp((1400 - s.zc) / 200); if (gone > 0 && k < 1) {
      const S = pose(w, { at: [home[0], home[1], Z], yaw: (turn * 360) / TAU - 90 - s.az, scale: s.gs }), half = [[-80, 0], [-68, 8], [-44, 12], [-14, 11], [-6, 296], [8, 296], [23, 10], [80, 5], [172, 3], [178, 52], [193, 52], [196, 3], [199, 0]], q = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])].map(([x, y]) => p(S.pt([x, y, 0])));
      g.with({ clip: range(73, (i) => p([WIDE * Math.cos((i / 72) * TAU), WIDE * Math.sin((i / 72) * TAU), Z])) }, () => g.poly(q, { fill: look.edge, alpha: 0.3 * gone * (1 - k) }));
    }
    const roll = lerp(lerp(fly.bank, -17, s.tip), 0, k), size = s.gs, q = p(at), m = 320 * size; if (size > 0.06 && near(env, q[0] - m, q[1] - m, q[0] + m, q[1] + m)) glider(w, look, { at, roll, yaw: (turn * 360) / TAU - 90 - s.az, pitch: lerp(3, -2, k), scale: size, rudder: 0, alpha: phase(size, 0.06, 0.12) }), w.done();
    // ---- three up, one down
    if (s.sum > 0) {
      const x = -158, y0 = p([0, -s.r, z])[1] + 80, h = 40, one = phase(s.sum, 0.1, 0.5), two = phase(s.sum, 0.45, 0.75), three = phase(s.sum, 0.7, 1), lab = (text, at, o) => g.label(text, at, { size: 20, bold: true, color: look.ink, ...o });
      g.line([[x - 26, y0], [x + 126, y0]], { stroke: look.edge, width: 1.3, dash: [5, 4], alpha: one }).line([[x + 34, y0 - 80], [x + 126, y0 - 80]], { stroke: look.edge, width: 1.3, dash: [5, 4], alpha: three });
      push(g, look, [x, y0], [0, -lift(80) * h * one * 1.045], { thick: 13, color: look.stream }); push(g, look, [x + 34, y0 - 3 * h], [0, fly.sink * h * two * 0.98], { thick: 13, color: look.steel });
      push(g, look, [x + 68, y0], [0, -2 * h * three], { thick: 13, color: look.edge });
      lab("3 up", [x, y0 - 3 * h - 10 * g.px], { alpha: one }); lab("1 down", [x + 34, y0 - 3 * h - 10 * g.px], { alpha: two, anchor: "start" }); lab("2 up", [x + 68 + 16, y0 - h * 0.7], { alpha: three, anchor: "start" });
    }
  },
  notes: {
    answer: "It circles inside a thermal, a column of warm air that is rising. The glider is always sinking through the air around it, by about one meter each second. If that air goes up three meters each second, the glider goes up two. When the climb ends, it glides to the next thermal.",
    meet: [
      ["Vultures and storks", "Big birds that circle without flapping are riding a thermal. Glider pilots watch for them, and birds and gliders often share the same one."],
      ["Puffy clouds on a sunny day", "Each small cloud with a flat bottom is the top of a thermal. The bottoms are all at about one height, because the rising air cools enough at the same level."],
      ["A bumpy landing", "Airplanes often shake on their way in on a hot afternoon. They are crossing one thermal after another, going up in each and down in between."],
    ],
    number: ["1°C", "How much rising dry air cools for every 100 meters it climbs. It cools because it swells as the pressure drops."],
    wrong: ["Hawks and gliders need wind to stay up.", "A thermal works on a calm day. All it needs is sun on the ground and air that can rise."],
    about: { name: "Thermal", wiki: "https://en.wikipedia.org/wiki/Thermal" }, see: ["flight/glide-ratio", "weather/cloud", "weather/dew-point", "weather/thunderstorm"],
  },
};
