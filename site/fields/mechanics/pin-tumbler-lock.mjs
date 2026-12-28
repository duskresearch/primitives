import { TAU, clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade, space } from "../../engine/solid.mjs";
import { LOCK, coil, keyEdge, pinTip } from "./parts.mjs";

// x runs into the lock from its front face, z is up, and z = 0 is the edge: the top of the plug, where the iron begins. The plug turns about z = -50.
const X = (i) => LOCK.first + i * LOCK.gap, A = -LOCK.axis, R = 50, LEN = X(4) + 42, ROOF = -LOCK.top, KEY = LOCK.blade, N = [0, 1, 2, 3, 4], RIGHT = LOCK.cuts, AWAY = 720, TURN = 74, OFF = 640, DROP = 800;

/** The five cuts of the key, how far the key is from home, where each pin's top stands (0 level with the edge, below it positive), and how far the plug really turns. */
const cutsOf = (s) => N.map((i) => (i === 2 ? lerp(s.c2, 46, phase(s.bad, 0.42, 1)) : s["c" + i]));
const outOf = (s) => AWAY * (1 - phase(s.k, 0, 0.7));
// Tolerance is in the drawing's units. Evaluate actual contact, including
// the slopes of neighboring cuts, for the narration and the moving plug.
const clearance = 1.2;
const aligned = (tops) => tops.every((height) => Math.abs(height) < clearance);
const seated = (s) => N.map((i) => pinTip(i, 0, cutsOf(s)) - RIGHT[i]);
function state(s, env) {
  const cuts = cutsOf(s), out = outOf(s), tips = N.map((i) => pinTip(i, out, cuts)), tops = tips.map((t, i) => t - RIGHT[i]), fits = aligned(tops), asked = env.since.turn < 99, t = env.still ? 2 : env.since.turn;
  // the button: the plug closes, turns with the right key, and comes back. With a wrong key it only rattles.
  const turn = !asked ? (fits ? TURN * phase(s.k, 0.89, 1) * (1 - phase(s.bad, 0, 0.36)) : 0) : fits ? 90 * phase(t, 0.75, 1.8) * (1 - phase(t, 3.3, 4.1)) : env.still ? 6 : 3 * Math.sin(Math.min(t, 0.9) * 21) * (1 - phase(t, 0.3, 0.9)); // a key that is stopped shakes, and in a still picture it stands a little askew
  return { cuts, out, tips, tops, fits, turn, asked, shut: Math.max(phase(s.shut, 0.1, 0.64), asked && fits ? phase(t, 0, 0.7) * (1 - phase(t, 4.15, 4.9)) : 0) };
}

const spun = (y, z, t) => { const c = Math.cos(t), k = Math.sin(t); return [y * c - z * k, A + y * k + z * c]; }; // a point beside the axis, after the plug has turned by t
const under = (k) => (k < KEY - 20 ? 88 : k < KEY - 10 ? 88 - 0.4 * (k - KEY + 20) : 84 - 0.92 * (k - KEY + 10)); // the straight side of the blade
/** The key's outline, from its ring to k units past its shoulder. */
function outline(cuts, upTo) {
  const end = clamp(upTo, 0, KEY), n = Math.max(2, Math.ceil(end / 2)), low = [0, KEY - 20, KEY - 10].filter((k) => k < end);
  return [...range(41, (i) => { const a = lerp(-0.775, -TAU + 0.73, i / 40); return [-84 + 64 * Math.cos(a), 5 + 60 * Math.sin(a)]; }), [0, 45], ...low.map((k) => [k, under(k) - 50]), [end, under(end) - 50], ...range(n + 1, (i) => { const k = end * (1 - i / n); return [k, keyEdge(k, cuts) - 50]; }), [0, -37]];
}
const EYE = range(36, (i) => [-84 + 33 * Math.cos((i / 36) * TAU), 5 + 29 * Math.sin((i / 36) * TAU)]);
function steelKey(w, look, { cuts, out, turn, upTo = KEY, layer }) {
  const t = rad(turn), c = Math.cos(t), k = Math.sin(t), g = w.g;
  w.extrude({ at: [-out, -4 * c, A - 4 * k], turn: [["x", turn]], axis: "y", shape: outline(cuts, upTo), holes: [EYE], h: 8, color: look.steel, side: shade(look.steel, -0.06), smooth: true, layer });
  const side = w.faces([0, -c, -k]) ? 1 : -1, end = Math.min(upTo, KEY - 20), [y, z] = spun(-4.05 * side, 0, t);
  w.decal([-out, y, z], [1, 0, 0], [0, k, -c], () => { // the groove along the blade, and the ring's bevel
    if (end > 4) g.poly([[4, 20], [end, 20], [end + (upTo > KEY - 20 ? 5 : 0), 27], [4, 27]], { fill: shade(look.steel, -0.26) }).line([[4, 20], [end, 20]], { stroke: shade(look.steel, -0.55), width: 0.9 }).line([[4, 27], [end, 27]], { stroke: shade(look.steel, 0.6), width: 1 });
    g.line(range(53, (i) => { const a = (i / 52) * TAU; return [-84 + 57 * Math.cos(a), 5 + 53 * Math.sin(a)]; }), { stroke: shade(look.steel, 0.6), width: 1.1, alpha: 0.9 });
  }, { layer: layer + 0.1 });
}

const SLOT = [[-4.6, -32], [4.6, -32], [4.6, -9], [8, -5], [8, 6], [1.5, 10], [1.5, 16], [7, 20], [7, 40], [-4.6, 40], [-4.6, 5], [-8, 1], [-8, -6], [-4.6, -9]];
/** The round face of the plug, with its keyhole. */
function face(w, look, turn, layer) {
  const g = w.g, [u, v] = [[0, -Math.cos(rad(turn)), -Math.sin(rad(turn))], [0, Math.sin(rad(turn)), -Math.cos(rad(turn))]], tone = w.tone([-1, 0, 0], look.bronze);
  w.decal([0, 0, A], u, v, () => g.circle([0, 0], 55, { fill: tone, stroke: look.edge, width: 1.2 }).circle([0, 0], 49, { stroke: shade(tone, 0.45), width: 1.1 }).circle([0, 0], 47.6, { stroke: shade(tone, -0.4), width: 0.9 }).poly(SLOT, { fill: shade(look.bronze, -0.76), stroke: look.edge, width: 1 }), { layer });
}
/** The cut through the middle of the plug, on the page: up the face, over the rim, and along the top, around the front of each hole. t: how far the plug has turned. */
function seam(w, t) {
  const at = (x, y, z) => { const [a, b] = spun(y, z, t); return w.p([x, a, b]); };
  const holes = N.flatMap((i) => range(13, (j) => { const a = Math.PI * (1 - j / 12), y = -12.8 * Math.sin(a); return at(X(i) + 12.8 * Math.cos(a), y, Math.sqrt(R * R - y * y)); }));
  return [at(0, 0, -55), at(0, 0, 55), at(8, 0, 55), at(8, 0, 50), ...holes, at(LEN, 0, 50)];
}
/** Everything on the near side of that cut, or everything behind it. */
const side = (line, near) => { const a = line[0], b = line.at(-1), k = 3000; return near ? [...line, [b[0] + k, b[1]], [b[0] + k, a[1] + k], [a[0], a[1] + k]] : [...line, [b[0] + k, b[1]], [b[0] + k, b[1] - k], [a[0] - k, b[1] - k], [a[0] - k, a[1] + k], [a[0], a[1] + k]]; };
/** The closed plug, as long as `long`. */
function plug(w, look, turn, long, layer) {
  const g = w.g, t = rad(turn), n = [0, -Math.sin(t), Math.cos(t)], o = { axis: "x", color: look.bronze, gloss: 0.16, n: 96 };
  if (long > 8) w.cylinder({ ...o, at: [8, 0, A], r: R, h: long - 8, layer }).cylinder({ ...o, at: [0, 0, A], r: 55, h: 8, layer: layer + 0.1 });
  const on = (x, r) => range(33, (i) => { const a = (i / 32) * TAU, d = t + Math.asin((r * Math.sin(a)) / R); return w.p([x + r * Math.cos(a), -R * Math.sin(d), A + R * Math.cos(d)]); });
  if (w.faces(n)) w.paint([0, 0, 0], () => N.filter((i) => X(i) + 13 < long).forEach((i) => g.poly(on(X(i), 12.8), { fill: shade(look.bronze, -0.72), stroke: look.edge, width: 1 })), { layer: layer + 0.2 });
  if (turn > 0.5 && w.faces(n)) w.paint([0, 0, 0], () => N.forEach((i) => g.poly(on(X(i), 11), { fill: mix(w.tone(n, look.cream), look.cream, 0.75), stroke: look.edge, width: 1.1 })), { layer: layer + 0.3 });
  if (turn > 3) turned(w, look, t, layer + 0.35);
  w.paint([0, 0, 0], () => { const f = space(g, w.view); face(f, look, turn, 0); f.done(); }, { layer: layer + 0.4 });
}
/** The push that turned the plug: a red band around it, as long as the plug's skin has moved. */
function turned(w, look, t, layer) {
  const n = 40, wide = 9, tip = Math.min(0.17, t / 2), at = (a, x) => [27 + x, -(R + 0.4) * Math.sin(a), A + (R + 0.4) * Math.cos(a)], half = (a) => wide * clamp((t - a) / tip), dir = (a) => [0, -Math.sin(a), Math.cos(a)];
  w.paint([0, 0, 0], () => { const rim = [[], []]; for (let i = 0; i < n; i++) { const a = (t * i) / n, b = (t * (i + 1)) / n, m = (a + b) / 2; if (!w.faces(dir(m))) continue; const q = [at(a, -half(a)), at(b, -half(b)), at(b, half(b)), at(a, half(a))].map(w.p), c = mix(w.tone(dir(m), look.push), look.push, 0.4); w.g.poly(q, { fill: c, stroke: c, width: 0.7 }); rim[0].push([q[0], q[1]]); rim[1].push([q[3], q[2]]); if (!i) rim[0].push([q[0], q[3]]); } w.g.line(rim.flat(), { stroke: look.edge, width: 1.2 }); }, { layer });
}
/** The flat face where the plug was cut in two, with its holes and its keyway. */
function cutFace(w, look, tilt) {
  const g = w.g, dark = shade(look.bronze, -0.7), hole = (x) => g.linear([x - 12.8, 0], [x + 12.8, 0], [[0, shade(look.bronze, -0.78)], [0.55, shade(look.bronze, -0.6)], [1, shade(look.bronze, -0.74)]]), deep = (x) => g.linear([x - 12.8, 0], [x + 12.8, 0], [[0, shade(look.bronze, -0.74)], [0.55, shade(look.bronze, -0.67)], [1, shade(look.bronze, -0.72)]]);
  w.decal([0, 0, A], [1, 0, 0], [0, Math.sin(rad(tilt)), -Math.cos(rad(tilt))], () => {
    const cut = [[0, -55], [8, -55], [8, -50], [LEN, -50], [LEN, 50], [8, 50], [8, 55], [0, 55]]; g.poly(cut, { fill: shade(look.bronze, 0.14), stroke: look.edge, width: 1.3 }).hatch(cut, { gap: 9, slope: Math.PI / 4, stroke: shade(look.bronze, -0.42), width: 1, alpha: 0.55 });
    N.forEach((i) => g.rect(X(i) - 12.8, -50, 25.6, 40, { fill: hole(X(i)) })); g.poly([[0, -32], [LEN - 8, -32], [LEN - 8, 41], [0, 41]], { fill: dark }); N.forEach((i) => g.rect(X(i) - 12.8, -32.5, 25.6, 73, { fill: deep(X(i)) }));
    g.line([[[0, -32], [X(0) - 12.8, -32]], ...N.map((i) => [[X(i) + 12.8, -32], [i < 4 ? X(i + 1) - 12.8 : LEN - 8, -32]]), [[0, 41], [LEN - 8, 41], [LEN - 8, -32]], ...N.flatMap((i) => [-12.8, 12.8].map((d) => [[X(i) + d, -50], [X(i) + d, -32]]))], { stroke: look.edge, width: 1.1 });
  }, { layer: 0 });
}
/** One pin of the pair, a round bar from height z0 to z1. pointed: the lower one, which rides on the key. */
function bar(w, look, x, z0, z1, pale, layer, pointed = false) {
  const h = z1 - z0; if (h < 0.4) return;
  w.lathe({ at: [x, 0, z0], profile: pointed ? [[3, 0], [11, Math.min(6.4, h * 0.6)], [11, h - 1.2], [9.8, h]] : [[11, 0], [11, h - 1.2], [9.8, h]], creases: pointed ? [1] : [], n: 32, color: pale ? look.cream : shade(look.steel, -0.14), gloss: 0.3, layer });
}

const BODY = [...range(57, (i) => { const a = lerp(0.42, TAU - 0.42, i / 56); return [-84 * Math.cos(a), 84 * Math.sin(a)]; }), ...range(9, (i) => { const a = (i / 8) * (Math.PI / 2); return [-178 - 13 * Math.sin(a), -21 - 13 * Math.cos(a)]; }), ...range(9, (i) => { const a = (i / 8) * (Math.PI / 2); return [-178 - 13 * Math.cos(a), 21 + 13 * Math.sin(a)]; })];
function body(w, look, slide) {
  const g = w.g; w.extrude({ at: [slide, 0, A], axis: "x", shape: BODY, h: LEN + 14, color: look.iron, smooth: true, rim: 0.045, layer: 0 });
  w.paint([slide, -34, 80], () => g.poly([[0.8, 27.6], [LEN + 13.4, 27.6], [LEN + 13.4, 126], [0.8, 126]].map(([x, z]) => w.p([slide + x, -34, z])), { fill: w.tone([0, -1, 0], look.iron) }), { layer: 0.1 }); // the far shoulder's outline would show through this side
  w.decal([slide, 0, A], [0, -1, 0], [0, 0, -1], () => g.circle([0, 0], 56, { fill: g.linear([-56, 0], [56, 0], [[0, shade(look.iron, -0.8)], [1, shade(look.iron, -0.45)]]), stroke: look.edge, width: 1.2 }), { layer: 0.2 });
}

/** Page place of a point in space, for a view. */
const seen = (yaw, pitch, [x, y, z]) => { const c = Math.cos(rad(yaw)), k = Math.sin(rad(yaw)); return [x * c - y * k, -((x * k + y * c) * Math.sin(rad(pitch)) + z * Math.cos(rad(pitch)))]; };
/** A camera: where it looks from, the point in the middle and the size of the view. On a phone it may stand somewhere else, so that a long lock fills a tall screen: tv is that view, tall its frame on the page. */
const cam = (yaw, pitch, c, [w, h], tall, set = {}, tv = [yaw, pitch]) => { const a = seen(yaw, pitch, c); return { set: { yaw, pitch, yawT: tv[0], pitchT: tv[1], ...set }, frame: [a[0] - w / 2, a[1] - h / 2, w, h], tall }; };
const viewOf = (s, tall) => (tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch });
/** The value of k when the key is this far from home. */
const near = (out) => { let a = 0, b = 0.7; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (AWAY * (1 - phase(m, 0, 0.7)) > out) a = m; else b = m; } return a; };
const grip = (s, i, tall) => { const v = viewOf(s, tall); return seen(v.yaw, v.pitch, [X(i), -4, -s["c" + i] - 9]); };

const CUT = Object.fromEntries(N.map((i) => ["c" + i, RIGHT[i]])), BLANK = Object.fromEntries(N.map((i) => ["c" + i, 22]));

export default {
  ask: "How does a lock know the right key from a wrong one?",
  opening: { yaw: 38, pitch: 22, yawT: 56, pitchT: 30, k: 0, off: 1, shut: 1, plug: 1, hang: 1, line: 0, bad: 0, ...CUT },
  title: { ...cam(38, 22, [-4, 0, 15], [495, 350], [-144, -262, 330, 440], { k: near(131) }, [62, 36]), at: "bl", room: [0.14, 0.03, 0.93, 0.725] },
  beats: [
    { say: "The key goes into a round plug. To open the door, the plug has to turn inside the iron body around it.", at: "l", ...cam(44, 16, [66, 0, 4], [420, 360], [-125, -245, 362, 395], { off: 0, k: near(48) }, [56, 26]) },
    { say: "Slide the body off. Springs in it push five steel pins down into the plug, like pegs. So the plug can't turn.", at: "bl", ...cam(28, 18, [215, 0, 12], [540, 330], [-60, -340, 330, 460], { off: 0.57 }, [56, 24]) },
    { say: "Inside each hole two pins touch. The spring pushes the steel pin down across the edge of the plug. The pale pin underneath rests on the key when it slides in.", at: "l", ...cam(20, 14, [122, 0, -8], [250, 230], [5, -105, 170, 230], { shut: 0, line: 1 }) },
    { say: "The key slides in below, and its bumpy edge lifts them. Some rise too far, so the pale one crosses the edge. Others don't rise enough.", at: "br", ...cam(16, 12, [106, 0, -25], [410, 240], [-24, -204, 258, 306], { shut: 0, k: near(44), line: 1 }, [34, 20]) },
    { say: "Push the key home. All five pairs now meet right at the edge of the plug. Locksmiths call this edge the shear line.", at: "br", ...cam(16, 12, [106, 0, -25], [410, 240], [-24, -204, 258, 306], { shut: 0, k: 0.7, line: 1 }, [34, 20]) },
    { say: "The pale pins have five lengths, and the longer the pin, the deeper its notch. Stand them in the key, and their tops make one straight line.", at: "br", ...cam(8, 8, [98, 0, -44], [370, 170], [-26, -95, 246, 220], { shut: 0, k: 0.7, plug: 0, hang: 0, line: 1 }, [38, 24]) },
    { say: "Nothing crosses the edge now, and the plug turns.", size: "l", at: "l", ...cam(46, 32, [44, 0, 50], [370, 340], [-118, -262, 304, 400], { k: 1 }, [60, 36]) },
    { say: "Cut one notch a little too shallow, and its pin sticks out of the plug. One pin across the edge is enough to keep the door shut.", at: "l", ...cam(30, 24, [140, 0, 20], [220, 180], [26, -157, 190, 220], { k: 1, bad: 1 }) },
  ],
  play: { say: "Here is a key with no notches yet. Cut each one until its pin is level with the edge, then turn the key.", at: "bl", ...cam(14, 13, [80, 0, 4], [450, 288], [-24, -204, 262, 306], { shut: 0, k: 0.7, bad: 0, line: 1, ...BLANK }, [34, 20]), room: [0.04, 0.09, 0.96, 0.83] },
  handles: N.map((i) => ({ key: "c" + i, min: 22, max: 68, label: `Depth of notch ${i + 1}`, from: 9, value: (s) => { const d = seated(s)[i]; return `Pin ${i + 1} ${Math.abs(d) < clearance ? "is level with the edge" : d < 0 ? "stands too high, so notch " + (i + 1) + " is too shallow" : "hangs too low, so notch " + (i + 1) + " is too deep"}`; }, at: (s, env) => (state(s, env).shut > 0 ? [env.view[0] - 90 * env.px, env.view[1]] : grip(s, i, env.tall)), drag: (p, s, env) => { const v = viewOf(s, env.tall), c = -(-p[1] - (X(i) * Math.sin(rad(v.yaw)) - 4 * Math.cos(rad(v.yaw))) * Math.sin(rad(v.pitch))) / Math.cos(rad(v.pitch)) - 9; return Math.abs(c - RIGHT[i]) < 2.6 ? RIGHT[i] : c; } })),
  buttons: [{ name: "turn", label: "Turn the key", from: 9, lasts: 5, says: (s) => (aligned(seated(s)) ? "No pin crosses the edge. The plug turns, and the lock is open" : "A pin crosses the edge, and the plug stays shut") }, { name: "cut", label: "Cut it for me", from: 9, lasts: 1, set: CUT }],
  thumb: 7, strip: [2, 4, 6, 7],
  draw(g, s, env) {
    const look = env.look, q = state(s, env), view = viewOf(s, env.tall), make = () => Object.assign(space(g, view), { view }), slide = OFF * s.off, long = clamp(slide, 0, LEN), t = rad(q.turn);
    let w = make();
    const o = w.p([0, 0, 0]), by = (x, y, z) => { const p = w.p([x, y, z]); return [p[0] - o[0], p[1] - o[1]]; }; // how far something moves on the page
    const closed = () => { const f = make(); plug(f, look, q.turn, long, 0); f.done(); };
    // what stands above the plug: the pieces that cross its edge, the springs, and the strip of iron they push against. All of it lifts off together.
    // While the body slides over them, they reach only as far as its front.
    const lift = by(0, 0, DROP * (1 - phase(s.hang, 0, 0.62))), above = (steel, end = LEN) => g.with({ at: lift }, () => {
      const cut = w.p([end, 0, 0])[0], rods = () => {
        w = make();
        if (steel) N.forEach((i) => { const top = -q.tops[i]; if (top > 0.3) bar(w, look, X(i), -0.6, top, true, 4); bar(w, look, X(i), Math.max(top, 0), top + LOCK.driver, false, 4); });
        w.paint([0, 0, 0], () => { const f = make(); N.forEach((i) => { const z = LOCK.driver - q.tops[i]; coil(f, look, { at: [X(i), 0, z], h: ROOF - z, r: 8, turns: 6, wire: 1.7 }); }); f.done(); }, { layer: 5 });
        w.done();
      };
      if (end < LEN) g.with({ clip: [[-2000, -2000], [cut, -2000], [cut, 2000], [-2000, 2000]] }, rods); else rods();
      const x1 = Math.min(LEN - 13, end); w = make(); w.box({ at: [(21 + x1) / 2, 0, ROOF], size: [x1 - 21, 34, 9], color: look.iron }); w.done();
    });
    if (s.off < 1) { body(w, look, slide); w.done(); }
    if (q.shut === 1) { closed(); if (slide > 21.5) above(true, Math.min(slide, LEN)); }
    else {
      // The plug in two halves. The near one comes toward you and drops off the page. When you turn the key yourself it slides in from the right, clear of the words. When only the key and the pale pins stay, the far one drops too.
      const line = seam(w, t), away = 1 - q.shut, gone = 1 - phase(s.plug, 0, s.shut > 0 ? 0.42 : 0.85); // it is back before the near half closes over it
      if (gone < 1) g.with({ at: by(0, 0, -DROP * gone) }, () => { g.with({ clip: side(line, false) }, closed); const f = make(); cutFace(f, look, q.turn); f.done(); });
      w = make(); steelKey(w, look, { cuts: q.cuts, out: q.out, turn: q.turn, layer: 1 }); N.forEach((i) => bar(w, look, X(i), -q.tips[i], -q.tops[i], true, 2, true)); w.done();
      if (lift[1] > -700) { g.with({ at: lift }, () => { w = make(); N.forEach((i) => bar(w, look, X(i), -q.tops[i], LOCK.driver - q.tops[i], false, 0)); w.done(); }); above(false); }
      if (s.line > 0) {
        const guide = [w.p([22, 0, 0]), w.p([262, 0, 0])], opacity = s.line * (1 - q.shut);
        if (q.fits) g.line(guide, { stroke: look.cream, thick: 3.8, alpha: opacity });
        g.line(guide, { stroke: look.ink, width: 1.5, dash: q.fits ? [] : [6, 5], alpha: opacity });
      }
      if (away < 1) g.with({ at: q.asked ? by(430 * phase(away, 0.12, 1), -110 * phase(away, 0, 0.5), 0) : by(0, -230 * phase(away, 0, 0.6), -480 * phase(away, 0.22, 1)) }, () => { g.with({ clip: side(line, true) }, closed); g.line(line, { stroke: look.edge, width: 1.3 }); });
    }
    if (q.shut > 0) { w = make(); steelKey(w, look, { cuts: q.cuts, out: q.out, turn: q.turn, upTo: q.out, layer: 6 }); w.done(); }
  },
  notes: {
    answer: "In this pin tumbler lock each spring pushes two pins together. The key lifts the lower pins until all five pairs meet at the shear line between the plug and the body. The plug can turn only when no pin blocks that line.",
    meet: [
      ["A front door", "Most house keys with a jagged edge work a lock like this one. Five or six pins are usual."],
      ["A padlock", "Many padlocks have the same row of pins in the base. When the plug turns, it lets go of the steel loop."],
      ["Khorsabad, Iraq", "A gate in the palace of King Sargon II, more than 2,700 years old, is said to have had a huge wooden lock. In old wooden pin locks each pin is one piece, and the key only has to lift it clear."],
      ["Linus Yale Jr.", "In 1865 he patented a lock like this one, with a key that was a thin slip of steel. People still call it a Yale lock."],
    ],
    number: ["16,807", "Five cuts with seven independent depths give this many patterns on paper. Real keys rule some out. A deep cut can run into its neighbor."],
    wrong: ["The teeth of the key push the bolt.", "The teeth only lift the pins. The flat sides of the key turn the plug, and a bar at the far end of the plug moves the bolt."],
    about: { name: "Pin tumbler lock", wiki: "https://en.wikipedia.org/wiki/Pin_tumbler_lock" },
    see: ["mechanics/master-key", "mechanics/wafer-lock", "mechanics/lever-lock", "mechanics/combination-lock"],
  },
};
