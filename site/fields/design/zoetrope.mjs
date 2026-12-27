import { TAU, clamp, lerp, mod, phase, polar, rad, range, smooth, unit, sub } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { hop, zoetrope } from "./parts.mjs";

// The drum of parts.mjs: twelve slits, each 0.104 rad wide, one turn a second. T is how far it has turned, in slits.
const R = 260, TALL = 205, A = TAU / 12, SLIT = 0.052, Z0 = TALL * 0.05, Z1 = TALL * 0.46, W = R * A, H = Z1 - Z0, BALL = 17, FLOOR = H * 0.86, OUT = 250, LASTS = 6;
/** A point on the wall: a is the angle around the drum (0 nearest to us, pi farthest), z the height. */
const wall = (pitch) => { const S = Math.sin(rad(pitch)), C = Math.cos(rad(pitch)); return (a, z, q = R) => [q * Math.sin(a), q * Math.cos(a) * S - z * C]; };
const shape = (u) => { const { h, squash } = hop(u), ry = BALL * (1 - squash); return { rx: BALL / (1 - squash), ry, y: FLOOR - ry - h * (FLOOR - 2 * BALL - H * 0.1), h }; };
/** What a strip turning too fast to follow looks like: how much red passes each height of the picture. */
const BLUR = range(28, (i) => { const y = ((i + 0.5) / 28) * H; return range(12, (k) => { const b = shape(k / 12), d = (y - b.y) / b.ry; return Math.abs(d) < 1 ? 2 * b.rx * Math.sqrt(1 - d * d) : 0; }).reduce((a, b) => a + b) / (12 * W); });
/** Slits passed u seconds after the button: up to speed in 0.8 s, twelve a second, then a slow stop after 60 slits. */
const speed = (u) => (u < 0 || u >= LASTS ? 0 : 12 * Math.min(1, u / 0.8, (LASTS - u) / 1.2));
const passed = (u) => (u >= LASTS ? 60 : u < 0.8 ? (7.5 * u * u) : u < 4.8 ? 4.8 + 12 * (u - 0.8) : 60 - 5 * (LASTS - u) ** 2);

/** On the shelf the drum moves on one drawing at a time, and rests with a drawing behind every slit. */
const nudged = (x) => Math.floor(x) + smooth(clamp((x - Math.floor(x) - 0.55) / 0.45));
// go: 0 turning slowly, 1 fast and seen over the rim, 2 fast and seen through the slits, 3 stopped, and turned by s.turn
function now(s, env) {
  const { twelve = Infinity, thirteen = Infinity } = env.since ?? {}, u = Math.min(twelve, thirteen), hand = env.hands && u < 1e6, go = hand ? 3 - speed(u) / 12 : s.go, own = s.turn + (hand ? passed(u) : 0) + phase(s.scan, 0.5, 1) * (mod(env.t * 0.36 + 0.03 + 6, 12) - 6); // on the close-up the drum creeps, and comes round after twelve slits
  const smear = go < 1 ? smooth(go) : go < 1.4 ? 1 : go < 2 ? 1 - smooth((go - 1.4) / 0.6) : go < 2.5 ? smooth((go - 2) / 0.5) : 1 - smooth(clamp((go - 2.5) / 0.5)), veil = go < 1 ? smooth(clamp(go / 0.8)) : go < 2.5 ? 1 : 1 - smooth(clamp((go - 2.5) / 0.5));
  return { go, smear, veil, T: go < 1 ? nudged(env.t / 1.7) : go < 2.5 ? Math.floor(hand ? own : env.t * 12) : own, thin: go > 1.2 && go < 2.5, n: Math.round(s.n) };
}
const rimAt = (s) => -1.2 + s.turn * A;

export default {
  ask: "Why does a zoetrope need slits?",
  live: true, still: 0.3,
  opening: { go: 0, turn: 0, pitch: 10.5, n: 12, eye: 0, was: 0, scan: 0, knob: 0 },
  frame: [-262, -290, 524, 420], tall: [-215, -300, 430, 480],
  title: { set: {}, frame: [-578, -287, 800, 500], tall: [-200, -290, 400, 440], at: "l", room: [0, 0, 1, 1] },
  beats: [
    { say: "Twelve drawings of a ball stand in a ring inside the drum. In each one the ball is a little farther along in its bounce.", at: "bl", flood: "enamel", set: { pitch: 38 }, frame: [-170, -262, 340, 150], tall: [-120, -300, 240, 260] },
    { say: "Spin it and look in over the rim. The drawings rush past and smear into a pink blur.", at: "r", set: { go: 1, pitch: 33 }, frame: [-275, -330, 550, 520], tall: [-232, -335, 464, 540] },
    { say: "Look through the slits,\nand the ball bounces.", size: "l", at: "bl", room: [0, 0, 1, 1], set: { go: 2, pitch: 9.7 }, frame: [-286, -169, 470, 294], tall: [-150, -215, 300, 300] },
    { say: "Stop the drum. Your eye looks in through one slit and sees one drawing.", at: "l", set: { go: 3, pitch: 42, eye: 1 }, frame: [-285, -290, 590, 500], tall: [-200, -290, 500, 520] },
    { say: "The drum turns, and now the wall is in the way. Behind it the drawings are moving on, and you can't see them do it.", at: "r", set: { go: 3, pitch: 42, eye: 1, turn: 0.5 }, frame: [-70, -110, 375, 330], tall: [-10, -120, 310, 330] },
    { say: "The next slit arrives, and so does the next drawing, on the very spot where the last one stood. The blue ring marks where the ball was.", at: "r", set: { go: 3, pitch: 42, eye: 1, turn: 1, was: 1 }, frame: [-170, -295, 475, 505], tall: [-240, -300, 380, 380] },
    { say: "The slit slides right while the drawing behind it slides left. By the time the slit has gone half a drawing's width, the whole drawing has passed it. The ball looks half as wide.", at: "bl", flood: "enamel", room: [0, 0, 1, 1], set: { go: 3, pitch: 9.7, turn: 2, scan: 1 }, frame: [-120, -170, 240, 158], tall: [-68, -176, 136, 176] },
    { say: "Each look lasts a sixtieth of a second, too short to smear much. Then the wall hides the strip until the next drawing stands in the same spot. Your brain joins the still drawings into one moving ball.", at: "r", set: { go: 2, pitch: 10 }, frame: [-280, -250, 560, 460], tall: [-215, -262, 430, 460] },
  ],
  play: { say: "Drag the rim and try to make\nthe ball bounce by hand. Then\nspin it. With thirteen drawings\nbehind the twelve slits, see\nwhich way the ball wanders.", at: "bl", room: [0, 0, 1, 1], set: { go: 3, pitch: 10, turn: 1, knob: 1 }, frame: [-406, -302, 780, 487], tall: [-254, -330, 508, 520] },
  choices: true, buttons: [{ name: "twelve", label: "Spin twelve drawings", from: 9, lasts: LASTS, set: { n: 12 }, says: "Behind the slits the ball bounced up and down in one place, until the drum slowed to a stop" }, { name: "thirteen", label: "Spin thirteen", from: 9, lasts: LASTS, set: { n: 13 }, says: "Behind the slits the ball bounced and drifted to the left, until the drum slowed to a stop" }],
  handles: [{ key: "turn", min: 0, max: 4.6, label: "How far the drum has turned, in slits", from: 9, at: (s) => wall(s.pitch)(rimAt(s), TALL),
    value: (s) => `Turned by ${s.turn.toFixed(1)} slits. ${Math.abs(s.turn - Math.round(s.turn)) < 0.15 ? "A drawing stands behind every slit" : "The drawings are between two slits"}` }],
  thumb: 0, strip: [1, 2, 3, 6],
  draw(g, s, env) {
    const { look } = env, { smear, veil, T, thin, n } = now(s, env), pitch = lerp(s.pitch, 9.7, smooth(clamp(s.scan / 0.6))), pt = wall(pitch), E = look.enamel, An = TAU / n;
    const band = [...range(65, (i) => pt(Math.PI / 2 + (i / 64) * Math.PI, Z0, R - 1)), ...range(65, (i) => pt(1.5 * Math.PI - (i / 64) * Math.PI, Z1, R - 1))], aim = sight(pt, T);
    // one drawing standing at angle c, k of its real width
    const picture = (c, u, k, a = 1 - phase(smear, 0.6, 1)) => {
      const b = shape(u), map = (x, y) => pt(c - ((x - W / 2) / W) * A * k, Z1 - y, R - 1), L = smear * W, thinOut = (2 * b.rx) / (2 * b.rx + L), ring = range(48, (i) => (i / 48) * TAU);
      if (Math.cos(c) > 0.3) return;
      g.poly(ring.map((q) => map(W / 2 + b.rx * (1.05 - 0.55 * b.h) * Math.cos(q) + (Math.sign(Math.cos(q)) * L) / 2, FLOOR + H * 0.045 + H * 0.022 * Math.sin(q))), { fill: look.black, alpha: a * (0.5 - 0.3 * b.h) * thinOut });
      g.poly(ring.map((q) => map(W / 2 + b.rx * Math.cos(q) + (Math.sign(Math.cos(q)) * L) / 2, b.y + b.ry * Math.sin(q))), { fill: look.red, alpha: a * thinOut });
      a = 1; if (smear < 1) g.line([map(W / 2 - (W / 2) * (An / A), 0), map(W / 2 - (W / 2) * (An / A), H)], { stroke: look.black, width: 1, alpha: 0.55 * (1 - smear) * a }).line(range(15, (i) => map(W * lerp(0.08, 0.92, i / 14), FLOOR)), { stroke: look.black, thick: 1.2, alpha: a });
    };
    const strip = () => {
      if (veil > 0 && veil <= 0.5) for (let j = 0; j < 12; j++) { const a = (j + T) * A; if (Math.cos(a) > -0.03) continue; const f = (Math.sin(a) + 1) / 2, k = f < 0.3 ? lerp(-0.52, -0.36, f / 0.3) : f < 0.75 ? lerp(-0.36, -0.12, (f - 0.3) / 0.45) : lerp(-0.12, -0.3, (f - 0.75) / 0.25); g.poly([pt(a - SLIT, TALL * 0.497), pt(a + SLIT, TALL * 0.497), pt(a + SLIT, TALL * 0.883), pt(a - SLIT, TALL * 0.883)], { fill: shade(E, k), alpha: phase(veil, 0, 0.42) }); }
      g.poly(band, { fill: g.linear([-R, 0], [R, 0], [[0, shade(look.paper, -0.34)], [0.3, shade(look.paper, -0.12)], [0.75, look.paper], [1, shade(look.paper, -0.2)]]), stroke: look.edge, width: 1 });
      g.with({ clip: band }, () => {
        if (thin) { let last = -9; for (let K = -4; K <= 3; K++) for (const [v, i] of range(n, (i) => [K * A - 0.01 + mod((i - (T % n)) * An - T * (A - An) - (K * A - 0.01), TAU), i]).filter(([v]) => v < (K + 2) * A - 0.01).sort((a, b) => a[0] - b[0])) { const at = (K * A + v) / 2; if (at - last > 0.4 * An) picture(Math.PI - (last = at), (i + 3) / n, 0.5); } }
        else for (let i = 0; i < n; i++) picture(Math.PI + ((T % n) * (A / An) - i) * An, (i + 3) / n, 1);
        const full = phase(smear, 0.45, 1);
        if (full > 0) { g.line(range(65, (i) => pt(Math.PI / 2 + (i / 64) * Math.PI, Z1 - FLOOR, R - 1)), { stroke: look.black, thick: 1.2, alpha: full }); BLUR.forEach((c, i) => c > 0.004 && g.poly([...range(33, (k) => pt(Math.PI / 2 + (k / 32) * Math.PI, Z1 - (i / 28) * H, R - 1)), ...range(33, (k) => pt(1.5 * Math.PI - (k / 32) * Math.PI, Z1 - ((i + 1) / 28) * H, R - 1))], { fill: look.red, alpha: c * full })); }
        // only the drawing you are looking at is lit
        if (s.eye > 0) for (const [a, b] of aim.open ? [[Math.PI / 2, aim.far[0]], [aim.far[1], 1.5 * Math.PI]] : [[Math.PI / 2, 1.5 * Math.PI]]) g.poly([...range(33, (i) => pt(lerp(a, b, i / 32), Z0 - 2, R - 1)), ...range(33, (i) => pt(lerp(b, a, i / 32), Z1 + 2, R - 1))], { fill: shade(E, -0.6), alpha: 0.4 * phase(s.eye, 0.6, 1) });
        ring(); });
      function ring() { if (s.was > 0) { const b = shape(2 / 12), c = Math.PI + A; g.line(range(49, (i) => { const q = (i / 48) * TAU; return pt(c - (b.rx * Math.cos(q)) / R, Z1 - b.y - b.ry * Math.sin(q), R - 1); }), { stroke: look.cyan, width: 3, alpha: s.was }); } };
      if (s.eye > 0 && aim.open) {
        const on = phase(s.eye, 0.75, 1) * aim.share, [a, b] = aim.far, spot = [...range(9, (i) => pt(lerp(a, b, i / 8), Z0, R - 1)), ...range(9, (i) => pt(lerp(b, a, i / 8), Z1, R - 1))];
        g.poly(aim.inside, { fill: look.yellow, alpha: 0.72 * on });
        // the drawing itself is seen in plain light
        g.with({ clip: spot, alpha: on }, () => { g.poly(spot, { fill: mix(look.paper, look.yellow, 0.12) }); for (let i = 0; i < n; i++) picture(Math.PI + (T - i) * An, (i + 3) / n, 1); ring(); }).poly(spot, { stroke: look.edge, width: 1.2, alpha: on });
      }
      // a fast wall: solid above and below, and one clear stripe where the slits run together
      if (veil > 0) {
        const lit = g.linear([-R, 0], [R, 0], [[0, shade(E, -0.12)], [0.2, shade(E, 0.32)], [0.42, shade(E, 0.04)], [0.8, shade(E, -0.34)], [1, shade(E, -0.5)]]), on = phase(veil, 0, 0.5), row = (z, a, b) => range(65, (i) => pt(lerp(a, b, i / 64), z)), q = Math.PI / 2;
        for (const [a, b, k] of [[0, 0.5, 1], [0.5, 0.88, 0.2], [0.88, 1, 1]]) g.poly([...row(TALL * a, -q, q), ...row(TALL * b, q, -q)], { fill: lit, alpha: k * on });
        g.line([row(TALL * 0.5, -q, q), row(TALL * 0.88, -q, q)], { stroke: look.edge, width: 0.9, alpha: 0.5 * on });
        const low = range(65, (i) => pt(lerp(-q, q, i / 64), TALL * 0.02, R + 4.5)); g.line(low, { stroke: look.edge, thick: 9 + 2.4 * g.px, cap: "butt", alpha: on }).line(low, { stroke: g.linear([-R, 0], [R, 0], [[0, shade(look.brass, -0.1)], [0.25, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.45)]]), thick: 9, cap: "butt", alpha: on });
      }
    };
    zoetrope(g, look, { at: [0, 0], R, tall: TALL, pitch, turn: T % 12, veil, art: () => {}, inside: strip });
    if (s.knob > 0) { const k = pt(rimAt(s), TALL), c = look.brass; g.with({ alpha: s.knob }, () => g.circle(k, 9, { fill: g.radial(k, 9, [[0, shade(c, 0.6)], [0.5, c], [1, shade(c, -0.5)]], [k[0] - 3, k[1] - 4]), stroke: look.edge, width: 1.2 })); }
    if (s.scan > 0.6) scanned(g, look, pt, s, picture, T);
    if (s.eye > 0) { const on = phase(s.eye, 0.75, 1), far = 1 - smooth(s.eye), e = [aim.eye[0] + far * 420, aim.eye[1] + far * 260]; g.poly(aim.outside, { fill: look.yellow, alpha: 0.8 * on }); eyeball(g, look, e, unit(sub(aim.mid, aim.eye))); }
  },
  notes: {
    answer: "A spinning strip of drawings is a blur, because your eye can't follow it. A slit lets you see each drawing for only a moment, then the wall hides the strip until the next drawing stands in the same spot. Your brain gets one still picture after another and joins them into movement.",
    meet: [["Toy shops, 1867", "William Lincoln, a student in Rhode Island, put the slits above the pictures so that the paper strips could be swapped. Milton Bradley sold the drum with strips by the dozen."], ["The New York subway", "Masstransiscope is a zoetrope 90 meters long in an old station in Brooklyn. The pictures stand still behind a wall of slits, and the train does the moving."], ["A physicist's version", "In the 1860s James Clerk Maxwell had one built with lenses in place of the slits. The figures looked sharper and no longer thin."]],
    number: ["1/60", "of a second is how long each slit here takes to pass, when the drum turns once a second."],
    wrong: ["The pictures move because the drum spins.", "Spinning alone gives you a blur. With slits, the movement appears because the wall hides the strip between one drawing and the next."],
    about: { name: "Zoetrope", wiki: "https://en.wikipedia.org/wiki/Zoetrope" }, see: ["perception/apparent-motion", "cinema/frame-rate", "photography/shutter"],
  },
};
/** The eye stands 250 outside the wall and looks through the slit at angle A, down to the drawing on the far side. All of it straight lines in space. */
function sight(pt, T) {
  const k = (OUT + 2 * R) / OUT, zf = [Z0, Z1], ze = 184, zn = zf.map((z) => lerp(ze, z, 1 / k)), eye = pt(A, ze, R + OUT), off = (mod(T + 0.5, 1) - 0.5) * A, lo = Math.max(-SLIT, off - SLIT), hi = Math.min(SLIT, off + SLIT), open = hi - lo > 1e-4;
  const near = (a, b) => [pt(A + a, zn[0]), pt(A + b, zn[0]), pt(A + b, zn[1]), pt(A + a, zn[1])], far = [Math.PI + A - hi * k, Math.PI + A - lo * k], share = smooth(clamp((hi - lo) / SLIT / 1.2));
  return { eye, open, far, share, mid: pt(A, (zn[0] + zn[1]) / 2), outside: hull([eye, ...near(-SLIT, SLIT)]), inside: open ? hull([...near(lo, hi), pt(far[0], zf[0]), pt(far[1], zf[0]), pt(far[1], zf[1]), pt(far[0], zf[1])]) : null };
}
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); };
  return [...half(p), ...half(p.reverse())];
}
function eyeball(g, look, c, d) {
  const r = 34, at = Math.atan2(d[1], d[0]), front = [c[0] + d[0] * r * 0.74, c[1] + d[1] * r * 0.74];
  g.shadow([c[0] + 8, c[1] + r * 1.15], r * 1.1, r * 0.34, 0.4).circle(c, r, { fill: g.radial(c, r, [[0, shade(look.paper, 0.2)], [0.6, look.paper], [1, shade(look.paper, -0.3)]], [c[0] - r * 0.3, c[1] - r * 0.4]), stroke: look.edge, width: 1.4 });
  g.ellipse(front, r * 0.3, r * 0.56, { fill: look.cyan, stroke: look.edge, width: 1.2 }, at).line(range(20, (i) => { const q = (i / 20) * TAU, turn = ([x, y]) => [front[0] + x * Math.cos(at) - y * Math.sin(at), front[1] + x * Math.sin(at) + y * Math.cos(at)]; return [turn([r * 0.15 * Math.cos(q), r * 0.3 * Math.sin(q)]), turn([r * 0.27 * Math.cos(q), r * 0.5 * Math.sin(q)])]; }), { stroke: shade(look.cyan, -0.45), width: 0.9 });
  g.ellipse([front[0] + d[0] * 1.5, front[1] + d[1] * 1.5], r * 0.14, r * 0.27, { fill: look.black }, at).circle(polar(r * 0.52, -2.3, c), r * 0.1, { fill: shade(look.paper, 0.6) });
}
/** One slit going right and one drawing going left. What each slit shows on its way stays on the wall for a moment, the way it does in your eye, until the next slit paints over it. */
function scanned(g, look, pt, s, picture, T) {
  const m = Math.floor(T + 0.5), a = T - m, e = a * A, q = A / 4, low = 0.5 * TALL, top = 0.88 * TALL, show = phase(s.scan, 0.6, 0.85), here = show * (1 - phase(Math.abs(a), 0.34, 0.5));
  const window = (from, to, i, age) => {
    if (to - from < 1e-3) return; const seen = [...range(13, (j) => pt(lerp(from, to, j / 12), low)), ...range(13, (j) => pt(lerp(to, from, j / 12), top))];
    g.with({ clip: seen, alpha: show * lerp(1, 0.6, clamp((age - 0.35) / 0.3)) }, () => { g.poly(seen, { fill: look.paper }); picture(Math.PI, (mod(i, 12) + 3) / 12, 0.5, 1); });
    g.poly(seen, { stroke: look.edge, width: 1, alpha: show });
  };
  window(Math.max(-q, e + SLIT), q, m - 1, a + 1); window(-q, Math.min(q, e - SLIT), m, a);
  if (here < 0.01) return;
  // the slit itself, and the drawing at its real size behind the wall
  g.line([pt(e - SLIT, low), pt(e + SLIT, low), pt(e + SLIT, top), pt(e - SLIT, top), pt(e - SLIT, low)], { stroke: look.yellow, width: 4, alpha: here });
  const b = shape((mod(m, 12) + 3) / 12), spot = (x, y) => pt(Math.PI + e - (x / W) * A, Z1 - y, R - 1), real = [[spot(-W / 2, 0), spot(W / 2, 0), spot(W / 2, H), spot(-W / 2, H), spot(-W / 2, 0)], range(49, (i) => spot(b.rx * Math.cos((i / 48) * TAU), b.y + b.ry * Math.sin((i / 48) * TAU)))];
  g.line(real, { stroke: mix(look.cyan, look.paper, 0.18), width: 2.6, dash: [7, 6], alpha: here });
  const x = pt(e, 0)[0], y = pt(0, top)[1] - 9, X = spot(0, 0)[0], Y = pt(0, low)[1] + 12, o = { thick: 2.2, alpha: here };
  g.arrow([x - 9, y], [x + 11, y], { stroke: look.yellow, ...o }).label("Slit", [x - 12, y], { anchor: "end", color: look.paper, alpha: here, size: 16 });
  g.arrow([X + 9, Y], [X - 11, Y], { stroke: mix(look.cyan, look.paper, 0.18), ...o }).label("Drawing", [X + 12, Y], { anchor: "start", color: look.paper, alpha: here, size: 16 });
}
