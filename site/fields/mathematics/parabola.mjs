// Wheels stand on a shelf and touch a pin. Their hubs lie on a parabola, which then spins into a dish.
// Flat part: the wall is the plane y = 0, x across, z up, pieces stand out toward you (-y). The pin is at z = a, the top of the shelf at z = -a,
// and the curve is z = x * x / (4 a). A wheel with its hub at x has radius z + a, so it always touches both.
import { P, TAU, add, clamp, dist, lerp, part, perp, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R as BALL, SUN, ball, lineShadow, surface, trail } from "./parts.mjs";

const A = 70, RIM = 150, TABLE = -A, WALL = 9, ABOVE = [0, 0.09, 1, 0.8]; // the dish is RIM from middle to edge. ABOVE: on a phone, the room over the words
const HUBS = [-218, -168, -122, -78, -34, 14, 58, 152, 215], RINGS = [[141, 22], [98, 16], [52, 8]], D = 26; // rings of paths into the dish: radius and how many
const GRIP = 150, dot = (m, n) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2], go = (m, d, k) => [m[0] + d[0] * k, m[1] + d[1] * k, m[2] + d[2] * k];
const rise = (r, a) => (r * r) / (4 * a), BEADS = RINGS.reduce((t, [, n]) => t + n, 0), tilt = (s, env) => s.pitch + (env.tall ? 13 * s.spin : 0), view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: tilt(s, env) }); // a phone looks further down into the dish, so it fills the page

/** How many beads still touch the pin when the light leans. Light that leans by an angle leaves the curve off by the same angle, so a bead goes by the pin at its distance from there times the sine. */
const hits = (a, lean) => RINGS.reduce((t, [r, n]) => t + ((rise(r, a) + a) * Math.abs(Math.sin(rad(lean))) < 13.3 ? n : 0), 0);
const told = (s) => { const n = hits(s.a, s.lean); return n === BEADS ? `all ${n} beads hit the pin` : n ? `${n} of ${BEADS} beads hit the pin` : "every bead misses the pin"; };

export default {
  ask: "Why does a dish send all the light that falls straight in to one spot?",
  live: true, still: 2.45,
  // many: the other wheels. small: the smallest wheel of all, under the pin. skip: how much of the line is missing at its start. crowd: how much of them shows. rims, legs: parts of a wheel. run: the line. spin: how far the curve has turned into a dish. fall: spokes for every path, and where light would be with no curve in its way. lean: degrees the light leans
  opening: { yaw: -7, pitch: 9, a: A, x: 104, main: 1, many: 0, crowd: 0, rims: 1, legs: 1, run: 0, skip: 0, small: 0, reach: 215, slant: 0, strip: 0, rain: 0, shelf: 1, spin: 0, glow: 0, fall: 0, lean: 0 },
  frame: [-60, -160, 290, 260], tall: [-90, -190, 320, 330],
  title: { set: { yaw: 16, pitch: 33, main: 0, shelf: 0, run: 1, reach: RIM, strip: 1, rain: 1, spin: 1, glow: 1 }, room: [0.3, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.8], frame: [-160, -240, 420, 366], tall: [-158, -380, 322, 490] },
  thumb: 0, strip: [2, 3, 6, 8],
  beats: [
    { say: "A brass pin stands above a shelf. Rest a wheel on the shelf so that its rim touches the pin. Now the hub is as far from the pin as it is from the shelf.", at: "tl", room: [0.36, 0.07, 1, 1], frame: [-50, -165, 280, 262], tallRoom: [0, 0.2, 1, 1], tall: [-22, -300, 246, 425] },
    { say: "Do the same with bigger wheels and smaller ones. Each rests on the shelf and touches the pin, so every hub is the same distance from both.", at: "bl", set: { many: 1, crowd: 1 }, room: [0, 0, 1, 0.8], tallRoom: [0, 0, 1, 0.8], frame: [-262, -232, 520, 330], tall: [-160, -355, 300, 460] },
    { say: "Take the rims away and join up the hubs. They all lie on one smooth curve. It is called a parabola.", at: "tc", room: [0.03, 0.06, 0.97, 0.97], tallRoom: [0, 0.16, 1, 1], set: { many: 1, crowd: 1, rims: 0, run: 1 }, frame: [-240, -190, 480, 290], tall: [-116, -215, 226, 330] },
    { say: "As a wheel grows, its hub backs away from the pin and from the shelf at the same speed. So the curve runs exactly halfway between the two spokes.", at: "tl", room: [0.5, 0, 1, 1], tallRoom: [0, 0.16, 1, 1], set: { x: 104, run: 1, skip: 0.5, small: 1, slant: 1, pitch: 6 }, frame: [-2.5, -150, 189.5, 237], tall: [-36, -190, 190, 295] },
    { say: "Each bead is light falling straight down, heading along the lower spoke. The curve lies halfway between the spokes, so it bounces the light onto the other one, which ends at the pin.", at: "l", set: { x: 98, rims: 0, run: 1, reach: RIM, strip: 1, rain: 1, glow: 1, pitch: 6 }, frame: [-165, -215, 330, 305], tallRoom: ABOVE, tall: [-156, -350, 312, 460] },
    { say: "A pale bead shows where light would be with no curve in its way. The two spokes are equally long, so as the pale beads reach the shelf, the brass ones all reach the pin.", at: "l", room: [0.33, 0, 1, 1], set: { x: 98, rims: 0, run: 1, reach: RIM, strip: 1, rain: 1, glow: 1, pitch: 6, fall: 1 }, frame: [-168, -200, 336, 290], tallRoom: ABOVE, tall: [-156, -350, 312, 460] },
    { say: "Spin the curve into a dish, and every bead hits the pin.", size: "l", at: "l", set: { yaw: 24, pitch: 40, main: 0, rims: 0, shelf: 0, run: 1, reach: RIM, strip: 1, rain: 1, glow: 1, spin: 0.62 }, room: [0.32, 0, 1, 0.97], frame: [-180, -238, 420, 372], tallRoom: ABOVE, tall: [-158, -380, 322, 490] },
    { say: "Every part of the dish leans halfway between straight down and the pin. Wherever light from straight above lands, it bounces to the pin, and light that comes in together gets there together.", at: "r", set: { yaw: 8, pitch: 30, main: 0, rims: 0, shelf: 0, run: 1, reach: RIM, strip: 1, rain: 1, spin: 1, glow: 1 }, frame: [-172, -196, 344, 262], tallRoom: ABOVE, tall: [-158, -370, 322, 480] },
  ],
  play: { say: "Try to make every bead miss. Drag the pin, and the dish changes shape to suit it. Lean the light, then send a flash.", at: "r", set: { yaw: 14, pitch: 34, main: 0, rims: 0, shelf: 0, run: 1, reach: RIM, strip: 1, rain: 1, spin: 1, glow: 1 }, frame: [-172, -204, 344, 300], tallRoom: [0, 0.06, 1, 0.72], tall: [-168, -330, 336, 440] },
  handles: [
    { key: "a", min: 48, max: 128, label: "Height of the pin", value: (s) => `In a dish 100 wide and ${Math.round(rise(RIM, s.a) / 3)} deep, the pin stands ${Math.round(s.a / 3)} above the bottom, and ${told(s)}`, from: 9, at: (s, env) => view(s, env).p([0, 0, s.a]), drag: (p, s, env) => -p[1] / Math.cos(rad(tilt(s, env))) },
    { key: "lean", min: -13, max: 13, label: "Lean of the light", value: (s) => { const d = Math.round(Math.abs(s.lean)); return `${d ? `The light leans ${d} degree${d > 1 ? "s" : ""}, coming in from the ${s.lean > 0 ? "left" : "right"}` : "The light falls straight down"}, and ${told(s)}`; }, from: 9, at: (s, env) => { const r = RINGS[0][0], z = rise(r, s.a) + 1; return view(s, env).p([r - Math.tan(rad(s.lean)) * (GRIP - z), 0, GRIP]); }, drag: (p, s) => { const r = RINGS[0][0]; return (Math.atan((r - p[0] / Math.cos(rad(s.yaw))) / (GRIP - 1 - rise(r, s.a))) * 180) / Math.PI; } },
  ],
  buttons: [{ name: "flash", label: "Send a flash", from: 9, lasts: 3.55 }],
  draw(g, s, env) {
    const { look } = env, { a } = s, w = view(s, env, g), p = w.p, squat = !env.tall && env.h <= 480, flat = 1 - smooth(s.spin * 4), turn = s.spin * Math.PI;
    const legs = shade(look.rose, -0.08), by = (x, y = 0) => { const o = p([0, 0, 0]), q = p([x, y, 0]); return { at: [q[0] - o[0], q[1] - o[1]] }; };
    // the shelf slides in from the right with the first wheel standing on it. The dish, folded thin, leaves to the left
    const ride = by(960 * (1 - smooth(part(s.shelf, 0.5, 1)))), lift = D * flat, folded = by(-620 * smooth(part(1 - s.strip, 0.7, 1)), -lift);
    // ---- the wall: shelf, wheels, spokes
    const on = (x, z, d = D) => p([x, -d, z]), drop = (x, z, d = D) => p([x + SUN * d, 0, z - 0.5 * d]);
    const rod = (q, k, c, o = 1) => { const [m, n] = q; if (dist(m, n) < 0.5 || o <= 0) return; const u = perp(unit(sub(n, m))), e = u[1] > 0 ? -1 : 1; g.line(q, { stroke: look.edge, thick: k + 2.2 * g.px, alpha: o }).line(q, { stroke: c, thick: k, alpha: o }).line(q.map((v) => add(v, u, e * k * 0.24)), { stroke: shade(c, 0.6), thick: k * 0.2, alpha: 0.8 * o }); };
    const wheel = (x, d, color, show, out = 1) => { // out: how far the spokes have grown from the hub
      const z = rise(x, a), r = z + a, k = 7.5 * s.rims, ring = (q, f) => range(97, (i) => f(x + q * Math.sin((i / 96) * TAU), z + q * Math.cos((i / 96) * TAU), d)), hub = on(x, z, d), feet = [on(0, a, d), on(x, -a, d)].map((f) => P(hub, f, out)), under = drop(x, z, d);
      return {
        r, shade: () => { if (k > 0.2) g.line(ring(r - k / 2, drop), { stroke: look.shadow, thick: k, alpha: 0.26 * show }); if (s.legs) g.line([drop(0, a, d), drop(x, -a, d)].map((f) => [under, P(under, f, out)]), { stroke: look.shadow, thick: 4, alpha: 0.2 * show * s.legs * clamp(out * 5) }); },
        body: () => g.with({ alpha: show }, () => {
          if (k < 0.2) return; const c = ring(r - k / 2, on);
          g.line(range(14, (i) => { const t = (i / 14) * TAU + 0.2; return [on(x + 9 * Math.sin(t), z + 9 * Math.cos(t), d), on(x + (r - k) * Math.sin(t), z + (r - k) * Math.cos(t), d)]; }), { stroke: look.edge, width: 1, alpha: (0.34 - 0.16 * s.many) * s.rims });
          g.line(c, { stroke: look.edge, thick: k + 2.2 * g.px }).line(c, { stroke: color, thick: k }).line(ring(r - k * 0.3, on).slice(62, 96), { stroke: shade(color, 0.55), thick: k * 0.2, alpha: 0.9 });
        }),
        legs: () => { feet.forEach((f) => rod([hub, f], 4.2, legs, show * s.legs)); },
        notch: () => { const n = Math.floor((r * out) / 20); g.line(feet.flatMap((f) => { const u = unit(sub(f, hub)), v = perp(u); return range(n, (i) => { const m = add(hub, u, (i + 1) * 20 * (dist(hub, f) / r / out)); return [add(m, v, 3.4), add(m, v, -3.4)]; }); }), { stroke: look.edge, width: 1.2, cap: "butt", alpha: show * s.legs }); },
        hub: () => { g.circle(add(hub, [2.6, 2]), BALL * 0.95, { fill: look.shadow, alpha: 0.35 * show }); ball(g, look, hub, { alpha: show }); },
      };
    };
    if (s.shelf > 0.5) g.with(ride, () => {
      const L = 420, top = -a, low = [-L, L].map((x) => drop(x, top - 20, 44));
      g.poly([drop(-L, top, 44), drop(L, top, 44), ...low.reverse()], { fill: look.shadow, alpha: 0.3 });
      w.box({ at: [0, -22, top - 20], size: [2 * L, 44, 20], color: look.box, top: shade(look.box, 0.3) }); w.done();
      g.line(range(43, (i) => [p([(i - 21) * 20, -44, top]), p([(i - 21) * 20, -44, top - (i % 5 === 1 ? 9 : 5.5)])]).filter((_, i) => Math.abs(i - 21) * 20 < L), { stroke: look.edge, width: 1, cap: "butt", alpha: 0.8 });
      g.line([[p([-L, -44, top - 15]), p([L, -44, top - 15.5])], [p([-L * 0.7, -44, top - 12]), p([L * 0.4, -44, top - 12.4])]], { stroke: shade(look.box, -0.35), width: 0.8, alpha: 0.6 });
    });
    const paints = [look.box, look.indigo, look.plaster, look.pine], rest = s.many > 0.002 && s.crowd > 0.002 ? (squat ? HUBS.slice(1, -1) : HUBS).map((X, i) => { const x = lerp(s.x, X, smooth(clamp(s.many * 1.5 - (Math.abs(X) / 215) * 0.5))); return [x, paints[(i * 3) % 4], clamp(Math.abs(x - s.x) / 12)]; }) : [];
    const wheels = s.main > 0.002 && (flat > 0 || s.rims > 0) ? [...rest, ...(s.small > 0.002 ? [[lerp(s.x, 0, smooth(s.small)), look.box, clamp(s.small * 3)]] : []), [s.x, look.brass, lerp(s.main, 1, s.rims)]].sort((m, n) => rise(n[0], a) - rise(m[0], a)).map(([x, c, o], i, l) => { const v = wheel(x, lerp(8, D, c === look.brass ? lerp(1, (i + 1) / l.length, s.crowd) : (i + 1) / l.length), c, o, lerp(flat, 1, s.rims)); if (s.shelf < 1 && s.rims) for (const k of ["shade", "body", "legs", "notch", "hub"]) { const fn = v[k]; v[k] = () => g.with(ride, fn); } return v; }) : [];
    if (s.fall > 0.01 && flat > 0) for (const [r] of RINGS) for (const x of [-r, r]) if (Math.abs(x - s.x) > 1) wheels.push(wheel(x, D, look.box, 1, smooth(s.fall) * flat));
    wheels.forEach((v) => v.shade()); wheels.forEach((v) => v.body());
    // ---- the dish, or the piece of it swept so far
    const zr = rise(RIM, a), cr = 1 / Math.max(0.05, Math.tan(rad(tilt(s, env)))), eye = [-Math.sin(rad(s.yaw)) * cr, -Math.cos(rad(s.yaw)) * cr];
    /** Is a point inside the dish hidden by the near wall? */
    const hidden = ([x, y, z]) => { // follow the sight line up to where it leaves the dish. Is there wall?
      if (s.spin < 0.02 || z >= zr) return false; const k = eye[0] ** 2 + eye[1] ** 2, b = x * eye[0] + y * eye[1] - 2 * a, h = (Math.sqrt(Math.max(0, b * b - k * (x * x + y * y - 4 * a * z))) - b) / k;
      return z + h < zr && (Math.atan2(y + eye[1] * h, x + eye[0] * h) + TAU) % Math.PI < turn;
    };
    const shown = (pts) => { const runs = [[]]; let was = false, last; for (const q of pts) { const now = hidden(q); if (last && now !== was) { let m = last, n = q; for (let i = 0; i < 5; i++) { const c = go(m, go(n, m, -1), 0.5); hidden(c) === was ? (m = c) : (n = c); } if (now) runs.at(-1).push(p(m)), runs.push([]); else runs.at(-1).push(p(n)); } if (!now) runs.at(-1).push(p(q)); was = now; last = q; } return runs.filter((r) => r.length > 1); };
    const across = (t, r, up = 0) => { const n = Math.hypot(1, r / (2 * a)), q = Math.abs(r) - ((Math.abs(r) / (2 * a)) * up) / n; return [Math.sign(r || 1) * q * Math.cos(t), Math.sign(r || 1) * q * Math.sin(t), rise(r, a) + up / n]; }; // a point on the curve turned by t, lifted off it by up
    if (s.spin > 0) {
      const foot = 1 - flat, rim = range(97, (i) => across((i / 96) * TAU, RIM)), wedge = s.spin > 0.995 ? [rim] : [0, Math.PI].map((t0) => [[0, 0, 0], ...range(41, (i) => across(t0 + (i / 40) * turn, RIM))]);
      wedge.forEach((r) => lineShadow(w, look, r, { floor: TABLE, fill: true, alpha: 0.3 * foot })); lineShadow(w, look, range(33, (i) => [46 * Math.cos((i / 32) * TAU), 46 * Math.sin((i / 32) * TAU), TABLE + 8]), { floor: TABLE, fill: true, alpha: 0.3 * foot }); w.done();
      if (foot > 0.02) w.lathe({ profile: [[48, 0], [48, 7], [15, 14], [11, 26], [11, -WALL - 1 - TABLE]].map(([r, z]) => [r * foot, TABLE + z * foot]), color: look.box, creases: [1] }); w.done(); // it rises to meet the dish
      if (flat > 0) { const up = range(61, (i) => across(0, lerp(-RIM, RIM, i / 60))), lo = up.map((_, i) => across(0, lerp(RIM, -RIM, i / 60), -WALL)), slid = folded.at[0] - by(0, -lift).at[0]; g.poly([...up, ...lo].map(([x, , z]) => add(drop(x, z, D), [slid, 0])), { fill: look.shadow, alpha: 0.28 * flat }); }
      g.with(folded, () => {
      const parts = s.spin > 0.995 ? [[0, TAU]] : [[0, turn], [Math.PI, Math.PI + turn]], n = Math.max(3, Math.round((84 * s.spin) / parts.length));
      const o = { nu: n, nv: 13, solid: true, shut: [s.spin > 0.995, false] };
      for (const [t0, t1] of parts) surface(w, look, (u, v) => across(lerp(t1, t0, u), RIM * v), { ...o, color: look.pine, rim: 1.1, gloss: 0.12 });
      w.done(); // the inside first, then the near wall over it. The wall turns away along a straight line in plan, at 2 a tan(pitch)
      const turnAway = 2 * a * Math.tan(rad(tilt(s, env))), front = rad(-90 - s.yaw), swept = (t) => s.spin > 0.995 || (t + 2 * TAU) % Math.PI < turn;
      for (const [t0, t1] of parts) for (let i = 0; i < n; i++) for (let j = 0; j < 9; j++) {
        const t = [lerp(t0, t1, i / n), lerp(t0, t1, (i + 1) / n)], q = [(RIM * j) / 9, (RIM * (j + 1)) / 9], m = (t[0] + t[1]) / 2, lean = (q[0] + q[1]) / 4 / a, h = Math.hypot(1, lean), out = [(Math.cos(m) * lean) / h, (Math.sin(m) * lean) / h, -1 / h];
        if (q[1] * Math.cos(m - front) < turnAway) continue; const c = w.tone(out, look.indigo, 0.2); g.poly([across(t[0], q[0], -WALL), across(t[1], q[0], -WALL), across(t[1], q[1], -WALL), across(t[0], q[1], -WALL)].map(p), { fill: c, stroke: c, width: 0.8 });
      }
      if (turnAway < RIM) for (const k of [-1, 1]) { const far = Math.acos(turnAway / RIM), side = range(25, (i) => front + (k * far * i) / 24).filter(swept).map((t) => p(across(t, turnAway / Math.cos(t - front), -WALL))); if (side.length > 1) g.line(side, { stroke: look.edge, width: 1.2 }); }
      for (const [t0, t1] of parts) {
        surface(w, look, (u, v) => across(lerp(t1, t0, u), RIM, -WALL * v), { ...o, nv: 1, color: look.box, rim: 1.1 });
        if (s.spin <= 0.995) for (const [t, k] of [[t0, 1], [t1, -1]]) w.face([...range(17, (i) => across(t, (RIM * i) / 16)), ...range(17, (i) => across(t, RIM * (1 - i / 16), -WALL))], { color: look.box, normal: [k * Math.sin(t), -k * Math.cos(t), 0], solid: true, width: 1.1, depth: w.depth(across(t, RIM * 0.6)) - 14 });
      }
      w.done();
      });
    } else if (s.strip > 0) {
      const X = RIM, k = WALL * s.strip, up = range(61, (i) => across(0, lerp(-X, X, i / 60))), lo = up.map((_, i) => across(0, lerp(X, -X, i / 60), -k)), out = [...up, ...lo];
      g.poly(out.map(([x, , z]) => drop(x, z, D)), { fill: look.shadow, alpha: 0.28 }).poly(out.map(([x, , z]) => on(x, z)), { fill: look.box, stroke: look.edge, width: 1.1 });
    }
    // ---- the line, spokes, light, the pin
    const spot = ([x, y, z]) => [x, y - lift, z], reach = squat ? Math.min(s.reach, 215 - 39 * s.many) : s.reach, curve = range(121, (i) => across(turn, lerp(-reach, reach, i / 120), 1.6)).slice(Math.floor(120 * s.skip), Math.ceil(121 * s.run));
    wheels.forEach((v) => v.legs()); wheels.forEach((v) => v.notch());
    if (s.slant > 0) this.slant(g, s, env, on);
    if (s.run > 0) g.with({ at: s.spin > 0 ? sub(folded.at, by(0, -lift).at) : [0, 0] }, () => shown(curve.map(spot)).forEach((r) => trail(g, look, r)));
    const tip = p([0, -lift, a]), low = range(25, (i) => (i / 24) * a).find((z) => !hidden([0, 0, z])) ?? a, stalk = () => { const f = p([0, -lift, low]); if (flat > 0) g.line([p([0, 0, a]), drop(0, a, D + 8)], { stroke: look.shadow, thick: 5, alpha: 0.35 * flat }); if (flat < 1) rod([[lerp(tip[0], f[0], 1 - flat), lerp(tip[1], f[1], 1 - flat)], tip], 4.6, look.brass); }; let hit = 0; const knob = () => { const r = 8.5 * (1 + 0.35 * Math.sin(Math.PI * hit)); if (hit > 0) g.circle(tip, 9 + 24 * (1 - (1 - hit) ** 3), { stroke: look.plaster, thick: 4 * (1 - hit), alpha: 1 - hit }); ball(g, look, tip, { r, color: look.brass }); g.circle(tip, r, { stroke: look.edge, width: 1 }); };
    if (s.rain > 0) {
      // beads set off level, off the page, and take 3.2 seconds. The threads come from further up
      const top = env.tall ? 370 + 310 * s.spin : 235 + 105 * s.spin, long = top + a, clock = env.hands ? env.since.flash : (env.t + 0.35 * s.fall) % 4.6, q = clamp((clock - 0.1) / 3.2) * long, size = 4.8 * s.glow * (1 - smooth((clock - 3.4) / 0.5)), dots = size > 0.05;
      if (s.rain > 0.99 && s.glow > 0.5 && hits(a, s.lean)) hit = clock < 3.9 ? clamp((clock - 3.3) / 0.6) % 1 : 0;
      const th = rad(s.lean), way = [Math.sin(th), 0, -Math.cos(th)], near = w.depth([0, 0, a]);
      const paths = RINGS.flatMap(([r, n]) => range(n, (i) => (i / n) * TAU).filter((t) => t % Math.PI <= turn + 1e-6).map((t) => { // m: where it lands. off: the way it bounces. L and T: how far it goes before and after
        const m = [r * Math.cos(t), r * Math.sin(t), rise(r, a)], k = Math.hypot(1, r / 2 / a), up = [-m[0] / 2 / a / k, -m[1] / 2 / a / k, 1 / k], off = go(way, up, -2 * dot(way, up));
        return { m: [m[0], m[1], m[2] + 1], off, L: dot(m, way) + top, T: dot(go([0, 0, a], m, -1), off) + 2.4 * Math.abs(s.lean), d: w.depth(m) };
      })).sort((m, n) => n.d - m.d);
      const thread = (pts, c) => { const bits = shown(pts.map(spot)); if (bits.length) g.line(bits, { stroke: shade(c, -0.62), thick: 1.9 + 1.5 * g.px }).line(bits, { stroke: c, thick: 1.9 }); };
      const bead = (at, c = look.brass) => { if (hidden(at)) return; const o = p(spot(at)); ball(g, look, o, { r: size, color: c }); g.circle(o, size, { stroke: look.edge, width: 1 }); };
      const down = ({ m, L }) => { const l0 = L + 420, l1 = lerp(l0, 0, Math.min(1, s.rain * 1.4)), lip = Math.max(l1, (zr - m[2]) / Math.cos(th)); thread([go(m, way, -l0), ...range(15, (i) => go(m, way, -lerp(lip, l1, i / 14)))], look.plaster); if (dots && q < L && L - q >= l1) bead(go(m, way, q - L)); };
      const back = ({ m, off, L, T }) => { const e = clamp(s.rain * 3.5 - 2.5) * T; if (e > 0) thread(range(17, (i) => go(m, off, (e * i) / 16)), look.box); if (dots && q >= L && e > 0) { bead(go(m, off, Math.min(q - L, T))); if (s.fall > 0.5 && flat > 0.5) bead([m[0], m[1], Math.max(top - q, 5.8 - a)], look.plaster); } };
      const far = paths.filter((m) => m.d >= near), front = paths.filter((m) => m.d < near);
      far.forEach((m) => { down(m); back(m); }); stalk(); front.forEach(back); knob(); front.forEach(down);
    } else { stalk(); knob(); }
    wheels.forEach((v) => s.rain < 0.5 && v.hub());
  },
  /** The two equal angles between the curve and the spokes at the hub. */
  slant(g, s, env, on) {
    const { look } = env, z = rise(s.x, s.a), c = on(s.x, z), to = Math.hypot(1, s.x / (2 * s.a)), u = [1 / to, s.x / (2 * s.a) / to], end = (k) => on(s.x + u[0] * k, z + u[1] * k), ang = (q) => Math.atan2(q[1] - c[1], q[0] - c[0]);
    const t = ang(end(-50)), f = (v) => { let d = v - t; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
    for (const q of [ang(on(0, s.a)), ang(on(s.x, -s.a))]) { const d = f(q), e = 0.045 * Math.sign(d); g.wedge(c, 48 * s.slant, t + e, t + d - e, { fill: mix(look.ground, look.pine, 0.62), stroke: look.edge, width: 1.1 }); }
  },
  notes: {
    answer: "Every point on a parabola is as far from a pin as from a flat shelf below it. That makes the curve lean halfway between straight down and the pin, all the way along. So light that falls straight into a dish of that shape bounces to the pin, and light that comes in together gets there together.",
    meet: [
      ["Satellite dishes", "The little arm holds a receiver where the pin is. The dish catches a wide patch of weak signal and brings it all to that one spot, as long as it is aimed at the satellite."],
      ["Flashlights", "Run it backward. A bulb where the pin is sends light out to the curve, and every bit that hits the curve leaves nearly straight ahead."],
      ["The Olympic flame", "In Olympia, Greece, the torch is lit by holding it at the bright spot of a curved mirror turned to the Sun."],
      ["A spinning bucket", "Water in a turning bucket climbs the sides until its surface is this curve. Some telescope mirrors are cast in a spinning oven for that reason."],
    ],
    number: ["500 m", "The width of the FAST radio telescope, a bowl built into a natural hollow in southwestern China. At rest it is part of a ball. Pistons underneath pull a patch 300 m wide into a parabola, aimed at whatever it is watching."],
    wrong: ["Any round bowl would do.", "A bowl cut from a ball sends light near its middle to one spot and light near its edge to another. The deeper the bowl, the worse the blur."],
    about: { name: "Parabola", wiki: "https://en.wikipedia.org/wiki/Parabola" }, see: ["optics/concave-mirror", "sports/projectile-arc", "architecture/catenary"],
  },
};
