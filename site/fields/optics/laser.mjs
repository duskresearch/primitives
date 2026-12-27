// A ruby laser: a rod in a coil of flash tube, between two mirrors. Light that runs straight along the rod is copied again and again. All other light leaves by the side.
import { add, clamp, hash, lerp, mod, phase, polar, rad, range, TAU, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { lit, trace, turned, wall } from "./parts.mjs";

// ---- Sizes. The rod lies along x, its light runs from one mirror to the other and back.
const ROD = 200, R = 26, FACE = 238, COIL = 50, TURNS = 6, PITCH = 54, X0 = -(TURNS * PITCH) / 2, LEVER = 112, RED = wavelength(694.3), INDEX = 1.76, OUT = 3400;
/** From the instrument (x along the rod, d away from you, h up) to the page. yaw turns the right end toward you, pitch looks down on it. On a phone the whole thing stands upright. */
const eyeOn = (yaw, pitch, tall) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), k = Math.cos(rad(pitch)), q = Math.sin(rad(pitch)); return (x, d = 0, h = 0) => { const p = [x * c + d * s, -h * k + (x * s - d * c) * q]; return tall ? [p[1], -p[0]] : p; }; };
const YAW = 26, PITCH_UP = 12, far = (x, w, h, a = 0.5, b = 0.5) => { const p = eyeOn(YAW, PITCH_UP)(x); return [p[0] - w * a, p[1] - h * b, w, h]; }, up = ([x, y, w, h]) => [y, -x - w, h, w];

// ---- Atoms, scattered in the rod. A few of them are where the story needs them: one starts, one makes two waves, two make four, four make eight.
const rowY = (k) => (k - 3.5) * 5.7, STORY = [[-150, 3], [-92, 4], [-34, 2], [-20, 5], [44, 1], [56, 6], [68, 0], [80, 7]], ROWS = STORY.map(([x, k]) => ({ x, y: rowY(k), s: x + 150 }));
const LOOSE = [[-172, -15, -80], [-116, 17, 68], [-62, -19, -102], [6, 20, 62], [110, -18.5, -68], [150, 15, 104], [-186, 13, 112]]; // these let go on their own, each its own way
const ATOMS = (() => {
  const list = [...ROWS.map((r) => ({ p: [r.x, r.y], at: r.s })), ...LOOSE.map(([x, y]) => ({ p: [x, y], loose: true, at: Infinity }))];
  for (let i = 0; i < 900 && list.length < 74; i++) { const p = [lerp(-194, 194, hash(i, 1)), lerp(-21, 21, hash(i, 2))]; if (list.some((a) => Math.hypot(a.p[0] - p[0], a.p[1] - p[1]) < (p[0] > 86 || p[0] < -150 ? 14.5 : 10.5))) continue; const near = Math.min(99, ...ROWS.filter((r) => r.x <= p[0]).map((r) => Math.abs(r.y - p[1]))); if (p[0] < 84 && near < 6.4) continue; list.push({ p, at: near < 6.4 ? p[0] + 150 : 388 + (238 - p[0]) + 476 * Math.floor(2.4 * hash(i, 3)) }); }
  for (let i = 0; i < 1200 && list.length < 100; i++) { const p = [lerp(-142, 88, hash(i, 11)), lerp(-21, 21, hash(i, 12))]; if (!list.some((a) => Math.hypot(a.p[0] - p[0], a.p[1] - p[1]) < 13)) list.push({ p, at: 0, idle: true }); } // the flash misses a few, and light goes past those unchanged
  return list.map((a, i) => ({ ...a, on: hash(i, 4), keep: !a.idle && hash(i, 5) > 0.7 ? 1 : 0 }));
})();
const flight = LOOSE.map(([x, y, deg]) => { const a = rad(deg), d = [Math.cos(a), Math.sin(a)], q = [x + (d[0] / d[1]) * (Math.sign(d[1]) * R - y), Math.sign(d[1]) * R], sx = clamp(d[0] * INDEX, -0.96, 0.96), e = [sx, Math.sign(d[1]) * Math.sqrt(1 - sx * sx)]; return [[x, y], q, add(q, e, 420)]; }); // it turns as it leaves the ruby, as light does

// ---- The bounces, traced. The left mirror may lean. The side of the rod is ground dull, so light that reaches it is lost.
const SIDES = [wall([-ROD, -R], [ROD, -R], { does: "stop" }), wall([ROD, R], [-ROD, R], { does: "stop" })], ENDS = [wall([-ROD, R], [-ROD, -R], { does: "glass", index: [1, INDEX] }), wall([ROD, -R], [ROD, R], { does: "glass", index: [1, INDEX] })];
const RIGHT = wall([FACE, -32], [FACE, 32]), leftAt = (deg) => { const v = turn([0, 32], rad(deg)); return wall(add([-FACE, 0], v, -1), add([-FACE, 0], v)); };
const bounces = (deg, n = 9) => { const left = leftAt(deg); return range(n, (i) => { const p = trace([FACE - 1, lerp(-13, 13, i / (n - 1))], [-1, 0], [left, RIGHT, ...SIDES, ...ENDS], { max: 60, far: 60 }); p.hits = p.on.filter((o) => o === left || o === RIGHT).length; return p; }); };
/** How bright the light gets. Each trip along the rod turns one wave into eight, and four trips use up every atom that is ready. */
const alive = (deg) => { if (Math.abs(deg) < 0.05) return 1; const l = bounces(deg); return l.reduce((a, p) => a + clamp(8 ** (p.hits + 0.5 - 4)), 0) / l.length; };
const wavy = (path, s0, s1, front, amp, step = 0.75, soft = 14) => { const out = []; let s = 0; for (let j = 1; j < path.length; j++) { const a = path[j - 1], b = path[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = unit([b[0] - a[0], b[1] - a[1]]), n = [-d[1], d[0]]; for (let q = Math.max(s, Math.ceil(s0 / step) * step); q < Math.min(s + L, s1); q += step) out.push(add(add(a, d, q - s), n, amp * clamp((s1 - q) / soft) * clamp((q - s0) / soft) * Math.sin(((q - front) * TAU) / 15))); s += L; } return out; };

const REST = { yaw: 0, pitch: 0, cut: 1, flash: 0.35, load: 1, side: 2, go: 0, full: 0, tail: 0, reach: 0, dust: 0, slant: 0, tilt: 0, bulb: 0 }, WHOLE = { yaw: YAW, pitch: PITCH_UP, cut: 0, flash: 1, load: 0, side: 0, full: 1, reach: 1 };
export default {
  live: true, still: 2,
  ask: "Why does a laser stay in a thin line?",
  opening: REST,
  frame: [-320, -185, 680, 320], tall: up([-290, -180, 600, 300]),
  title: { set: WHOLE, frame: [-312, -212, 900, 500], tall: up([-300, -168, 640, 330]), at: "br", room: [0, 0, 1, 1] },
  beats: [
    { say: "For an instant, a red beam crosses a dark room. You see it only where dust knocks a little of the light toward your eyes. All the rest is going one way.", at: "bl", set: { ...WHOLE, dust: 1 }, frame: far(820, 190, 118), tall: up(far(820, 150, 96)) },
    { say: "The light was made in this rod of ruby. The glass coil around it gives off a flash of white light.", at: "br", set: { ...WHOLE, full: 0, tail: 1 }, frame: [-300, -142, 600, 278], tall: up([-295, -146, 590, 276]) },
    { say: "A few of the atoms in the rod are chromium, which makes it red. The flash loads most of those. A loaded atom holds a little energy for a moment, ready to give it back as light.", at: "bl", set: { flash: 0.9, side: 0 }, frame: [-222, -104, 444, 226], tall: up([-120, -78, 250, 156]), room: [0, 0, 1, 0.815] },
    { say: "Some let go on their own, any which way. Their light leaves through the side and is lost. An ordinary lamp makes all of its light like this.", at: "br", set: { side: 1 }, frame: [-230, -128, 460, 256], tall: up([-190, -118, 340, 236]) },
    { say: "One lets go along the rod. Its wave passes a loaded atom, and that atom gives up its light too: same color, same direction, in step.", at: "bl", set: { go: 104 }, frame: [-162, -38, 134, 80], tall: up([-156, -32, 118, 64]) },
    { say: "One wave becomes two, then four, then eight, all in step.", size: "l", at: "tl", set: { go: 386 }, frame: [-154, -120, 307, 192], tall: up([-141, -64, 262, 128]), room: [0, 0, 1, 1] },
    { say: "Mirrors at both ends send the light back through the rod, sometimes hundreds of times, and it picks up more copies on every trip. Light on a slant walks off the side and is gone.", at: "bl", set: { go: 1090, full: 0.5, slant: 1 }, frame: [-270, -84, 540, 190], tall: up([-262, -80, 524, 160]) },
    { say: "One mirror lets a little of it through. That is the beam.", at: "br", set: { go: 1500, full: 1, reach: 1 }, frame: [128, -72, 250, 144], tall: up([140, -56, 190, 112]) },
    { say: "Only light that ran straight along the rod was copied enough to get bright. All of it goes the same way, so it holds together in a thin line instead of spreading out like the light of a lamp.", at: "bl", set: { ...WHOLE, side: 2, go: 1500, bulb: 1 }, frame: [-330, -218, 1180, 737], tall: [-290, -790, 640, 1090], room: [0, 0, 1, 1] },
  ],
  play: { say: "The mirror with the lever leans, so it throws the light into the side of the rod. Stand it up straight and bring the beam back. A real laser is lost at a far smaller lean.", at: "br", set: { yaw: 0, pitch: 0, cut: 1, flash: 0.5, load: 1, side: 2, go: 1500, full: 1, reach: 1, tilt: 7, bulb: 0 }, frame: [-326, -146, 660, 284], tall: up([-266, -138, 540, 262]) },
  handles: [{ key: "tilt", min: -12, max: 12, label: "Lean of the mirror with the lever, in degrees", from: 10, value: (s) => { const k = alive(s.tilt), n = Math.round(bounces(s.tilt)[4].hits); return k > 0.95 ? "The mirror stands straight, the light runs back and forth, and the beam is on" : `The mirror leans ${Math.abs(s.tilt).toFixed(1)} degrees, and the light is lost after ${n} bounce${n === 1 ? "" : "s"}`; },
    at: (s, env) => eyeOn(0, 0, env.tall)(...(([x, y]) => [x, 0, -y])(add([-245, 0], turn([0, -LEVER], rad(s.tilt))))),
    drag: ([x, y], s, env) => { const p = env.tall ? [-y, x] : [x, y], a = (Math.atan2(p[0] + 245, -p[1]) * 180) / Math.PI; return Math.abs(a) < 0.7 ? 0 : clamp(a, -12, 12); } }],
  thumb: 0, strip: [2, 5, 7, 9],
  draw(g, s, env) {
    const { look, tall, t } = env, F = eyeOn(s.yaw, s.pitch, tall), ax = F(1), rot = Math.atan2(ax[1], ax[0]), k = Math.hypot(...ax), m = Math.sqrt(Math.max(0, 1 - k * k)) / k, pink = mix(RED, look.ink, 0.62), glowOf = s.full * alive(s.tilt), [vx0, vy0, vx1, vy1] = env.view;
    const along = (draw) => g.with({ rot, scale: [k, 1] }, draw), tone = (c, r, gloss = 0.2) => g.linear([0, -r], [0, r], range(13, (j) => { const v = -1 + j / 6, w = Math.sqrt(Math.max(0, 1 - v * v)), n = turn([0, v], rot), hi = Math.max(0, n[0] * -0.4 + n[1] * -0.62 + w * 0.68) ** 14; return [j / 12, shade(lit(c, 0, v, w, rot), gloss * hi)]; }));
    const half = (x, r, a) => range(19, (i) => { const q = lerp(-Math.PI / 2, Math.PI / 2, i / 18) + a; return [x + m * r * Math.cos(q), r * Math.sin(q)]; });
    const drum = (x0, x1, r, color, o = {}) => { g.poly([...half(x0, r, Math.PI), [x1, -r], [x1, r]], { fill: o.fill ?? tone(color, r), stroke: look.edge, width: 1.2 }); if (o.lines) g.line(range(o.lines, (i) => { const y = r * Math.sin(lerp(-1.45, 1.45, i / (o.lines - 1))); return [[x0 + 1, y], [x1 - 1, y]]; }), { stroke: look.edge, width: 0.9, alpha: 0.6 }); if (m > 0.02) g.ellipse([x1, 0], m * r, r, { fill: o.face ?? lit(color, 0.3, 0, 0.8), stroke: look.edge, width: 1.1 }); };
    g.flood(look.ground);
    if (s.flash > 0) g.glow([0, 0], 330, look.light, 0.2 * s.flash);

    // ---- the rail and its posts
    const quad = (pts, n, c) => { const p = pts.map((v) => F(...v)), q = turn([n[0], n[1]], tall ? -Math.PI / 2 : 0); g.poly(p, { fill: lit(c, q[0], q[1], n[2]), stroke: look.edge, width: 1.2 }); }, [L, W, h0, h1] = [302, 30, -122, -105], iron = look.iron;
    if (s.pitch > 0.3) quad([[-L, -W, h1], [L, -W, h1], [L, W, h1], [-L, W, h1]], [0, -1, 0.3], iron);
    quad([[-L, -W, h0], [L, -W, h0], [L, -W, h1], [-L, -W, h1]], [0, 0, 1], shade(iron, -0.12)); if (s.yaw > 0.3) quad([[L, -W, h0], [L, W, h0], [L, W, h1], [L, -W, h1]], [1, 0, 0.3], iron);
    g.line(range(59, (i) => { const x = -290 + i * 10; return [F(x, -W, h1), F(x, -W, h1 - (i % 5 ? 3 : 5.5))]; }), { stroke: look.ink, width: 0.9, alpha: 0.45 }); g.type("RUBY  694.3 nm", F(0, -W, h0 + 4.6), 7.2, { rot, fill: look.ink, weight: 600, track: 0.6, alpha: 0.7, base: "alphabetic" });
    const rise = F(0, 0, 1), upward = Math.atan2(rise[1], rise[0]), post = (x, from, to, c, r = 6) => g.with({ at: F(x, 0, from), rot: upward }, () => turned(g, look, [[0, r + 5], [6, r + 5], [6.1, r], [to - from, r]], c, { rot: upward, creases: [1] }));
    for (const x of [-245, -186, 186, 246]) post(x, h1, Math.abs(x) > 200 ? -34 : -28, iron); 

    // ---- the mirrors: a disc in a ring. The left one leans on its pivot and has a lever.
    const mirror = (x, deg, full) => g.with({ at: [x, 0], rot: rad(deg) }, () => {
      const f = full ? 1 : -1, silver = g.linear([0, -31], [0, 31], [[0, shade(look.silver, 0.25)], [0.35, shade(look.silver, -0.2)], [0.5, shade(look.silver, 0.35)], [1, shade(look.silver, -0.35)]]);
      if (full) { g.with({ at: [0, -36], rot: -Math.PI / 2 }, () => turned(g, look, [[0, 6], [8, 6], [10, 3.4], [LEVER - 44, 2.8]], look.brass, { rot: rot - Math.PI / 2 + rad(deg), creases: [1] })); g.circle([0, -LEVER], 9.5, { fill: g.radial(add([0, -LEVER], turn([-3.4, -4.2], -rot - rad(deg))), 14, [[0, shade(look.enamel, 0.5)], [0.4, look.enamel], [1, shade(look.enamel, -0.5)]]), stroke: look.edge, width: 1.2 }); }
      if (!full) g.rect(-8, -31, 3, 62, { fill: look.silver, stroke: look.edge, width: 0.9 });
      drum(-6, 6, 38, look.brass, { lines: 26, face: g.linear([0, -38], [0, 38], [[0, shade(look.brass, 0.2)], [1, shade(look.brass, -0.3)]]) });
      if (m > 0.02) g.ellipse([6, 0], m * 31, 31, { fill: full ? silver : mix(look.edge, look.glass, 0.5), stroke: look.edge, width: 1 });
      if (s.cut > 0.01) { const y = 31 * s.cut, w = 6, p = [[-w, -y], [w, -y], [w, y], [-w, y]]; g.poly(p, { fill: full ? shade(look.brass, -0.3) : mix(look.ground, look.glass, 0.42), stroke: look.edge, width: 1 }); if (full) g.hatch(p, { stroke: look.edge, gap: 5, alpha: 0.5 }); else g.line([[3, -y * 0.8], [3, y * 0.5]], { stroke: look.ink, thick: 1.2, alpha: 0.4, cap: "round" });
        for (const q of [-1, 1]) { const c = [[-w, q * 31], [w, q * 31], [w, q * 38], [-w, q * 38]]; g.with({ alpha: s.cut }, () => g.poly(c, { fill: lit(look.brass, 0, 0, 1), stroke: look.edge, width: 1.1 }).hatch(c, { stroke: look.edge, gap: 4, alpha: 0.5 })); } }
      if (full) g.rect(6, -31, 3, 62 , { fill: silver, stroke: look.edge, width: 0.9, alpha: 1 - Math.min(1, m * 8) }).circle([0, 0], 3.6, { fill: shade(look.iron, -0.2), stroke: look.edge, width: 1.1, alpha: 1 - Math.min(1, m * 8) });
    });
    along(() => mirror(-246, s.tilt, true));

    // ---- the flash tube, wound around the rod
    const helix = (a) => F(X0 + (a / TAU) * PITCH, COIL * Math.sin(a), -COIL * Math.cos(a)), on = s.flash;
    const pipe = (p, back, cap = "butt") => { const c = (v) => (back ? g.linear(p[0], p.at(-1), range(13, (i) => { const q = i / 12; return [q, mix(v, look.ground, 0.46 * (2 * Math.sqrt(q * (1 - q))) ** 0.8)]; })) : v); g.line(p, { stroke: look.edge, thick: 14.6, cap }).line(p, { stroke: c(mix(look.ground, look.glass, 0.62)), thick: 12.6, cap }).line(p, { stroke: c(mix(mix(look.ground, look.glass, 0.3), look.light, on * 0.9)), thick: 8.6, cap }).line(p, { stroke: c(mix(look.light, look.ink, 0.6)), thick: 4.2, alpha: on, cap }).line(p.map(([x, y]) => [x - 2.2, y - 3.2]), { stroke: look.ink, thick: 1.3, alpha: back ? 0.24 : 0.6, cap: "round" }); }, shine = (p, k = 1) => { if (on > 0) g.with({ blend: "screen" }, () => { for (let w = 60; w > 14; w -= 4) g.line(p, { stroke: look.light, thick: w, alpha: 0.024 * on * k, cap: "round" }); }); };
    const arc = (a, b) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / 0.1)); return range(n + 1, (i) => helix(lerp(a, b, i / n))); };
    range(TURNS, (i) => { pipe(arc(TAU * i - 0.05, TAU * i + Math.PI + 0.05), true); }); shine([...range(TURNS, (i) => arc(TAU * i, TAU * i + Math.PI)), ...[X0, -X0].map((x) => [F(x, 0, -COIL), F(x, 0, -88)])], 0.8);
    for (const x of [X0, -X0]) { const p = [F(x, 0, -COIL), F(x, 0, -88)]; pipe(p, false, "round"); post(x, h1, -84, look.brass, 7.8); }

    // ---- the ruby rod in its two clamps
    const ruby = g.linear([0, -R], [0, R], [[0, mix(RED, look.ink, 0.4)], [0.05, RED], [0.14, mix(RED, look.edge, 0.42)], [0.24, mix(RED, look.edge, 0.3)], [0.36, mix(RED, look.edge, 0.68)], [0.8, mix(RED, look.edge, 0.74)], [0.93, mix(RED, look.edge, 0.38)], [1, mix(RED, look.ink, 0.12)]]), end = g.linear([0, -R], [0, R], [[0, mix(RED, look.ink, 0.45)], [0.5, mix(RED, look.edge, 0.15)], [1, mix(RED, look.edge, 0.4)]]);
    const bar = (x0, x1) => drum(x0, x1, R, RED, { fill: ruby, face: end });
    /** A beam whose middle is brightest, as a laser's is. */
    const beam = (x0, x1, w, v, white = 1) => { if (v > 0.004 && x1 > x0) { const H = 2.7 * w; g.with({ blend: "screen" }, () => g.rect(x0, -H, x1 - x0, 2 * H, { fill: g.linear([0, -H], [0, H], range(41, (i) => { const y = ((i / 20 - 1) * H) / w, I = Math.exp(-5.2 * y * y), wing = 0.42 * Math.exp(-1.5 * y * y) * (1 - (y / 2.7) ** 2); return [i / 40, alpha(mix(RED, look.ink, 0.86 * I * white * clamp(v * 1.25 - 0.1)), clamp(v * (0.75 * I + wing)))]; })) })); } };
    /** Where light reaches the dull side of the rod, it scatters and is gone. */
    const lost = ([x, y], v, c = RED) => { if (v <= 0) return; const up = Math.sign(y) || 1; g.glow([x, y], 17, c, 0.85 * v); g.with({ blend: "screen", alpha: v }, () => range(9, (i) => { const a = (up * Math.PI) / 2 + (i - 4) * 0.3, l = 13 + 11 * hash(i, 41), p = polar(2, a, [x, y]), e = polar(2 + l * v, a, [x, y]); g.line([p, e], { stroke: g.linear(p, e, [[0, alpha(mix(c, look.ink, 0.5), 0.9)], [1, alpha(c, 0)]]), width: 1.4 }); })); };
    along(() => {
      beam(-FACE, -ROD, 13, glowOf); bar(-ROD, -191); drum(-191, -181, 32, iron, { lines: 18 }); bar(-181, 181); drum(181, 191, 32, iron, { lines: 18 }); bar(191, ROD);
      if (s.cut > 0) for (const x of [-191, 181]) { const y = R * Math.min(1, s.cut * 1.02); g.with({ clip: [[x - 1, -y], [x + 11, -y], [x + 11, y], [x - 1, y]] }, () => g.rect(x - 1, -R, 12, 2 * R, { fill: ruby })); }
      if (on > 0) g.with({ blend: "screen" }, () => g.poly([...half(-ROD, R, Math.PI), ...half(ROD, R, 0)], { fill: RED, alpha: 0.2 * on }));
      // atoms: bright while they hold energy, dark once they have given it back
      const lone = s.side > 0;
      ATOMS.forEach((a) => {
        const got = a.idle ? 0 : phase(s.load, 0.55 * a.on, 0.55 * a.on + 0.4), gone = a.loose ? phase(s.side, 0, 0.12) : phase(s.go, a.at - 1, a.at + 9), e = lerp(got * (1 - gone), got * a.keep, a.loose && !lone ? 0 : glowOf * phase(s.go, 900, 1400)), pop = a.loose || a.idle ? 0 : clamp((s.go - a.at) / 5) * clamp(1 - (s.go - a.at) / 46);
        if (e > 0.02) g.glow(a.p, 9.5, look.light, 0.42 * e); if (pop > 0) g.glow(a.p, 13, RED, 0.8 * pop);
        g.circle(a.p, 2.7, { fill: g.radial(add(a.p, turn([-0.9, -1], -rot)), 3.6, [[0, mix(mix(RED, look.ink, 0.25), look.ink, e)], [0.5, mix(mix(RED, look.edge, 0.4), look.light, e)], [1, mix(mix(RED, look.edge, 0.75), look.brass, e)]]), stroke: mix(look.edge, look.brass, e * 0.5), width: 1 });
      });
      // light that got away through the side
      if (s.side > 0 && s.side < 2) flight.forEach((p, i) => { const front = s.side * (96 + 46 * hash(i, 8)), v = 1 - phase(front, 170, 250); if (v > 0) { const w = wavy(p, Math.max(0, front - 62), front, front, 2.6); if (w.length > 2) g.with({ blend: "screen", alpha: v }, () => g.line(w, { stroke: RED, thick: 5, alpha: 0.3 }).line(w, { stroke: mix(RED, look.ink, 0.4), thick: 1.7 })); } });
      beam(-FACE + 1, FACE, 12.5, glowOf);
      // the waves, each new one beside the last and in step with it
      const fade = 1 - phase(s.go, 1110, 1460); if (s.go > 0.5 && fade > 0) {
        const span = 2 * FACE, zig = (y) => range(6, (i) => [i % 2 ? FACE : -FACE, y]), u = FACE - 150, grow = clamp((s.go - 388) / 500);
        g.with({ blend: "screen", alpha: fade }, () => ROWS.forEach((r) => { if (s.go <= r.s) return; const w = wavy(zig(r.y), u + Math.max(r.s, s.go - span * 0.98), u + s.go, u + s.go, 2.35); if (w.length > 2) g.line(w, { stroke: RED, thick: 5.4 + grow, alpha: 0.34 }).line(w, { stroke: mix(RED, look.ink, 0.42 + 0.2 * grow), thick: 1.6 + 0.3 * grow }); }));
      }
      // one ray that set off on a slant
      if (s.slant > 0) for (const [x, y, deg, a] of [[24, -9, 13, 0], [66, 12, -17, 0.18]]) { const v = phase(s.slant, a, 0.82 + a), p = trace([x, y], [Math.cos(rad(deg)), Math.sin(rad(deg))], [leftAt(0), RIGHT, ...SIDES], { max: 20, far: 40 }); if (v <= 0.01) continue; const L = Math.hypot(p[1][0] - x, p[1][1] - y), w = wavy(p, 0, L * v, L, 2.35, 0.75, 6); if (w.length > 2) g.line(w, { stroke: look.edge, thick: 5.6, alpha: 0.6 }).line(w, { stroke: mix(RED, look.ink, 0.8), thick: 1.9 }); lost(p.at(-1), phase(v, 0.86, 1)); }
      // a leaning mirror sends every ray off to the side
      if (s.full > 0 && Math.abs(s.tilt) > 0.01 && glowOf < 0.995) g.with({ blend: "screen", alpha: s.full * (1 - glowOf) }, () => bounces(s.tilt, 7).forEach((p) => { let n = 0; for (let j = 1; j < p.length; j++) { const v = clamp(0.3 + 0.2 * n, 0, 0.9), o = [p[j - 1], p[j]]; g.line(o, { stroke: RED, thick: 3.6, alpha: 0.35 * v + 0.1 }).line(o, { stroke: pink, thick: 1, alpha: v }); if (p.face[j - 1] && (p.on[j - 1] === RIGHT || p.on[j - 1].does === "mirror")) n++; } if (p.end === "stop") lost(p.at(-1), 1); }));
    });
    // ---- an ordinary lamp, for comparison: its light goes every way and thins out
    if (s.bulb > 0) { const c = tall ? [-158, -446] : [650, 336], v = s.bulb, K = 1.25, w = 62, U = unit(ax), D = U[0] * c[1] - U[1] * c[0]; g.glow(c, 400, look.light, 0.5 * v); g.with({ blend: "screen", alpha: v }, () => range(40, (i) => { const a = (i / 40) * TAU + 0.05, to = -Math.sign(D) * (U[0] * Math.sin(a) - U[1] * Math.cos(a)), l = Math.min((0.7 + 0.5 * hash(i, 51)) * 260, to > 0.01 ? (Math.abs(D) - 24) / to - K * (w + 12) : 1e4) * phase(v, 0.1, 1), p = polar(K * (w + 12), a, c), e = polar(K * (w + 12) + l, a, c); if (Math.abs(Math.sin(a) - 1) > 0.12) g.line([p, e], { stroke: g.linear(p, e, [[0, alpha(look.light, 0.75)], [1, alpha(look.light, 0)]]), width: 1.4 }); }));
      g.with({ at: c, scale: K }, () => { g.with({ at: [0, 74], rot: Math.PI / 2 }, () => { turned(g, look, [[0, 27], [4, 28], [40, 28], [48, 18], [54, 10]], look.brass, { rot: Math.PI / 2, creases: [2, 3] }); g.line(range(5, (i) => [[7 + i * 7.4, -28], [10 + i * 7.4, 28]]), { stroke: look.edge, width: 1.4, alpha: 0.7 }); });
        const side = [[27, 74], [31, 58], [50, 38]], arc = range(41, (i) => polar(w, lerp(0.66, -Math.PI - 0.66, i / 40))), shape = [...side, ...arc, ...side.map(([x, y]) => [-x, y]).reverse()]; g.poly(shape, { fill: g.radial([0, 0], w * 1.15, [[0, alpha(look.light, 0.95 * v)], [0.35, alpha(look.light, 0.5 * v + 0.05)], [1, alpha(mix(look.glass, look.light, v), 0.16 + 0.1 * v)]]), stroke: mix(look.glass, look.ink, 0.4), width: 1.3 });
        g.line([[[-9, 72], [-15, 8]], [[9, 72], [15, 8]]], { stroke: look.iron, thick: 2 }).line(range(31, (i) => [lerp(-15, 15, i / 30), 6 + 4 * Math.sin(i * 1.6)]), { stroke: mix(look.brass, look.ink, v), thick: 2.6 }); g.arc([0, 0], w * 0.84, rad(200), rad(245), { stroke: look.ink, thick: 3, alpha: 0.5, cap: "round" }); }); }
    // ---- the near half of the coil, opened from the middle, with the tube's cut ends
    if (s.cut < 0.985) shine(range(TURNS, (i) => { const c = (s.cut * Math.PI) / 2, a = TAU * i + Math.PI, b = a + Math.PI / 2; return [arc(a, b - c), arc(b + c, a + Math.PI)]; }).flat(), 1 - s.cut);
    range(TURNS, (i) => { const c = (s.cut * Math.PI) / 2, a = TAU * i + Math.PI, b = a + Math.PI / 2; if (s.cut < 0.004) pipe(arc(a, a + Math.PI), false); else if (s.cut < 0.985) for (const p of [arc(a, b - c), arc(b + c, a + Math.PI)]) pipe(p, false); if (s.cut > 0.004) for (const q of [b - c, b + c]) { const p = helix(q); g.circle(p, 7.1, { fill: mix(look.ground, look.glass, 0.7), stroke: look.edge, width: 1.2 }).circle(p, 4.5, { fill: mix(mix(look.ground, look.glass, 0.25), look.light, on), stroke: look.edge, width: 0.9 }); if (on > 0) g.glow(p, 24, look.light, 0.4 * on); } });
    along(() => {
      // ---- the mirror that lets a little through, and the beam beyond it
      mirror(246, 0, false); const from = 252 + phase(s.tail, 0.5, 1) * OUT, to = 252 + s.reach * OUT, a = Math.max(from, -1e4); if (s.cut > 0.5) beam(FACE, 252, 10.5, glowOf * Math.min(1, s.reach * 8) * (2 * s.cut - 1) * 0.75);
      beam(a, to, 9, glowOf * 0.84 * (1 - 0.6 * s.dust), 1 - s.dust); if (m > 0.02 && glowOf > 0 && s.reach > 0) g.glow([252, 0], 26, RED, 0.7 * glowOf * clamp(s.reach * 6) * (1 - phase(s.tail, 0.4, 0.6)));
      // dust in the air, bright only where the beam crosses it
      const seen = s.reach * (1 - phase(s.tail, 0.5, 1)); if (seen > 0) { const wide = (vx1 - vx0) / k; if (wide < 900) range(520, (i) => { const x = 640 + 380 * hash(i, 21) + 3 * Math.sin(t * 0.3 + i), y = (hash(i, 22) + hash(i, 23) - 1) * 74 + 2 * Math.sin(t * 0.4 + i * 2.3), b = Math.exp(-((y / 9.5) ** 2)) * glowOf * seen, r = 0.35 + 1.5 * hash(i, 24) ** 5; g.circle([x, y], r, { fill: mix(look.iron, pink, clamp(b * 1.8)), alpha: (0.16 + 0.84 * b) * clamp((900 - wide) / 400) }); });
        if (wide < 900) { const near = seen * glowOf * clamp((900 - wide) / 400); g.with({ blend: "screen" }, () => range(820, (i) => { const x = 640 + 380 * hash(i, 61) + 4 * Math.sin(t * 0.22 + i * 1.7), y = (hash(i, 62) + hash(i, 63) + hash(i, 64) - 1.5) * 17 + 1.2 * Math.sin(t * 0.35 + i), b = Math.exp(-((y / 9) ** 2)), q = hash(i, 65), big = q > 0.982; g.circle([x, y], big ? 2 + 2.6 * hash(i, 66) : 0.2 + 0.75 * q ** 4, { fill: mix(RED, look.ink, big ? 0.3 : 0.35 + 0.6 * hash(i, 67)), alpha: near * b * (big ? 0.2 : 0.95) }); })); } // the finest dust, thick enough in the beam to draw it, and a few grains too near to be sharp
        if (s.dust > 0) { const c = [820, 0.5], mote = range(15, (i) => polar(2.5 + 1.5 * hash(i, 31), (i / 15) * TAU, c)); g.with({ blend: "screen", alpha: s.dust }, () => { g.glow(c, 26, RED, 0.8); range(26, (i) => { const q = (i / 26) * TAU + 0.1 * hash(i, 33), l = 20 + 26 * hash(i, 34), p = polar(6.5, q, c), e = polar(6.5 + l * phase(s.dust, 0.3, 1), q, c); g.line([p, e], { stroke: g.linear(p, e, [[0, mix(RED, look.ink, 0.55)], [1, alpha(RED, 0)]]), width: 1.3 }); }); }); g.poly(mote, { fill: g.linear(add(c, [-3.6, -1]), add(c, [3.8, 1]), [[0, look.ink], [0.45, mix(look.ink, RED, 0.3)], [1, mix(RED, look.edge, 0.45)]]), stroke: look.edge, width: 1.1, alpha: s.dust }).line([1, 4, 6, 9, 12].map((i) => [mote[i], add(c, [0.7, -0.4])]), { stroke: mix(RED, look.edge, 0.55), width: 0.9, alpha: 0.55 * s.dust }); } }
    });
  },
  notes: {
    answer: "The beam of a laser like this one stays thin because all of its light goes the same way. Inside, light runs back and forth between two mirrors. The atoms it passes add copies of it that travel in the same direction, in step. Light on a slant leaves through the side before it can grow, so only the straight light gets bright.",
    meet: [
      ["The first one", "Theodore Maiman ran the first laser on 16 May 1960, in California. He used a ruby rod 1 centimeter thick, with a mirror coated on each end, inside a coiled flash lamp. Each flash gave a burst of red light about a thousandth of a second long."],
      ["Checkouts", "A supermarket scanner sweeps a thin red laser beam across the bars of a barcode and reads how much light comes back from the dark and light ones."],
      ["The internet", "Nearly everything sent between continents travels under the sea as flashes of laser light, inside glass fibers about as thin as a hair."],
      ["The name", "Laser is short for light amplification by stimulated emission of radiation. Stimulated emission is the step where one wave makes an atom give off a matching one."],
    ],
    number: ["6.5 km", "About how wide the beam is when scientists fire a laser at the Moon to measure its distance. Even a laser widens a little, the air widens it more, and the trip is about 385,000 kilometers. In still air it can be nearer 2 km."],
    wrong: ["You can see a laser beam from the side.", "In clean air you mostly can't. What you see is dust, smoke or fog in its path, throwing a little of the light your way. The air itself throws far less, enough to show a strong green beam at night."],
    about: { name: "Laser", wiki: "https://en.wikipedia.org/wiki/Laser" }, see: ["color/fluorescence", "music/resonance", "optics/interference", "optics/concave-mirror"],
  },
};
