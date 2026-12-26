import { clamp, lerp, part, range, smooth, through, turn as spinned } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cut, dropColor } from "./parts.mjs";

// Right-handed scissors, seen from the right. The screw is at [0, 0, 0], the cut runs along x, y goes away from us, z is up. The sheet lies at z = 0.
// Each edge is a straight line H from the screw, so the edges cross at H / sin(half the opening), and that crossing runs to the tip as they close.
const H = 34, L = 560, THICK = 9, ARM = 392, LEFT = 90, RIGHT = 940, WIDE = 250, CUT = 300, SHEET = 2.4, TWIG = 23;
const rad = (d) => (d * Math.PI) / 180, meet = (open) => Math.min(L * 0.995, H / Math.sin(rad(open)));
const SHUT = (Math.asin(H / (L * 0.995)) * 180) / Math.PI;
// one blade and its handle, lying along x, edge down. The other is the same, upside down
const BLADE = [[-96, 17], [-60, 30], [0, 45], [40, 45], [150, 38], [300, 22], [440, 0], [530, -19], [L - 2, -H + 3], [L, -H], [50, -H], [44, -H - 6], [20, -44], [-30, -40], [-96, -25]];
const GRIP = through([[-70, 24], [-160, 9], [-250, 0], [-330, 0], [-420, -2], [-492, -36], [-508, -92], [-466, -143], [-388, -160], [-308, -142], [-258, -96], [-205, -50], [-130, -31], [-70, -30]], 5, true);
const HOLE = range(40, (i) => [-388 + 86 * Math.cos((i / 40) * 6.2832), -81 + 52 * Math.sin((i / 40) * 6.2832)]);

export default {
  ask: "Where do scissors cut?",
  opening: { open: 15, yaw: -16, pitch: 20, upright: 0, section: 0, loose: 0, bow: 0, sheet: 1, twig: 0, push: 0, slit: 0, lean: 0 },
  frame: [-500, -300, 1050, 560], tall: [-330, -330, 660, 660],
  title: { set: { open: 14.5, lean: -60 }, frame: [-480, -262, 940, 500], tall: [-430, -420, 620, 920], at: "bl", room: [0.23, 0, 1, 0.84] },
  beats: [
    { say: "Two blades cross at a screw. Their edges meet at one small spot, marked blue, and only that spot cuts.", at: "tr", set: { open: 12, lean: -28 }, frame: [-60, -130, 480, 290], tall: [-75, -245, 300, 400] },
    { say: "Close the handles, and the spot runs out along the blades. The paper parts behind it.", at: "bl", set: { open: 5, pitch: 44 }, frame: [-120, -200, 760, 500], tall: [-50, -100, 480, 470] },
    { say: "Stop there, and look at one place from the front. One edge waits above the paper, the other below.", at: "r", set: { open: 8.3, yaw: -72, pitch: 9, section: 1 }, frame: [54, 22, 70, 72], tall: [66, 8, 54, 66] },
    { say: "One edge pushes down, the other pushes up, and the paper tears between them.", at: "r", size: "l", set: { open: 5, yaw: -72, pitch: 9, section: 1 }, frame: [64, 28.5, 50, 54], tall: [70, 14, 46, 56] },
    { say: "Loosen the screw, and the paper folds into the gap.", at: "r", set: { open: 5, yaw: -72, pitch: 9, section: 1, loose: 1 }, frame: [67, 28.5, 50, 54], tall: [72, 14, 46, 56] },
    { say: "So each blade is bent like a bow, far less than it is drawn here. The two touch only at the screw and at the blue spot.", at: "bl", set: { open: 5.9, yaw: 0, pitch: 64, upright: 1, bow: 1, sheet: 0 }, frame: [-110, -120, 720, 250], tall: [-70, -80, 400, 580] },
    { say: "As the handles close, the spot slides to the tips. The bent steel pushes back like a spring, so the edges stay pressed together all the way.", at: "tr", set: { open: 3.66, yaw: 0, pitch: 64, upright: 1, bow: 1, sheet: 0 }, frame: [130, -100, 480, 210], tall: [10, 40, 330, 460] },
    { say: "Close to the screw, the blades push more than three times as hard as your hand. That is enough to cut a twig.", at: "br", set: { open: 28, yaw: 24, pitch: 17, sheet: 0, twig: 1, push: 1, lean: -75 }, frame: [-490, -345, 1040, 730], tall: [-420, -510, 700, 980] },
    { say: "At the tips the push is weaker, but all of it lands on the one spot where the edges cross. The paper tears there, then at the next spot, all along the line.", at: "tl", set: { open: 3.9, push: 1, lean: -75 }, frame: [180, -110, 560, 300], tall: [-50, -650, 310, 520] },
  ],
  play: { say: "Squeeze the handles and cut. Find the place where the blades push only as hard as your hand.", at: "bl", set: { open: 21, push: 1, slit: 0, lean: -75 }, frame: [-500, -372, 1080, 690], tall: [-400, -510, 690, 1000] },
  handles: [{ key: "open", keys: ["open", "slit"], ranges: { open: [SHUT, 23], slit: [0, L] }, min: SHUT, max: 23, label: ["Half the opening between the blades, in degrees", null], from: 10,
    value: (s) => `At the blue spot the blades push ${(ARM / meet(s.open)).toFixed(1)} times as hard as your hand`,
    at: (s, env) => spinned(ring(view(null, s, env), s.open), leaning(s, env)),
    drag: (p, s, env) => { const w = view(null, s, env); let best = s.open, far = 1e9; for (let i = 0; i <= 120; i++) { const o = lerp(SHUT, 23, i / 120), q = spinned(ring(w, o), leaning(s, env)), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < far) { far = d; best = o; } } return { open: best, slit: Math.max(s.slit, meet(s.open), meet(best)) }; } }],
  draw(g, s, env) { g.with({ rot: leaning(s, env) }, () => scene(g, s, env)); },
  notes: {
    answer: "At one small spot, where the two edges cross. There one blade pushes the paper down while the other pushes it up, and the paper tears between them. As the handles close, the spot runs from the screw to the tips. The blades are slightly bent, so they stay pressed together at that spot.",
    meet: [["In the wrong hand", "The push of a right hand squeezes right-handed blades together. A left hand pushes them apart, and the paper folds. True left-handed scissors are a mirror image."], ["Garden shears", "Put a branch deep in, close to the screw. Out at the tips the same squeeze may only dent the bark."], ["Sheffield, England", "Robert Hinchliffe made scissors of cast steel for everyone here in 1761. A few people in the city still put each pair together by hand. They are called putters."], ["Wrapping paper", "Hold the blades nearly shut and slide them forward. The spot stays in one place, and the paper runs past it."]],
    number: ["2", "Places where closed blades touch: the screw and the cutting spot. Hold a pair up to a window, almost shut, and look for light between them."],
    wrong: ["Scissors cut because they are as sharp as knives.", "Their edges are much blunter than a knife. They cut because they pass each other so closely that the paper has nowhere to bend."],
    about: { name: "Scissors", wiki: "https://en.wikipedia.org/wiki/Scissors" }, see: ["mechanics/leverage", "mechanics/wedge"],
  },
};
function scene(g, s, env) {
  const { look } = env, w = view(g, s, env), X = meet(s.open), end = lerp(RIGHT + 30, CUT, smooth(part(s.section, 0, 0.78))), away = (1 - smooth(part(s.sheet, 0.45, 1))) * 1150;
  const lower = blade(w, look, s, X, -1, end), upper = blade(w, look, s, X, 1, end), sheet = paper(w, look, s, X, end, away);
  if (s.section < 0.6) g.with({ alpha: 1 - part(s.section, 0.1, 0.6) }, () => { const c = dropColor(look.ground, look); g.with({ at: spinned([20, 30 - 8 * part(s.pitch, 60, 90)], -leaning(s, env)) }, () => { for (const o of [...lower.outline, ...(s.sheet > 0.01 ? sheet.outline : []), ...upper.outline]) g.poly(o, { fill: c, stroke: c, width: 0.5, rule: "evenodd" }); }); });
  if (s.twig > 0.01) twig(g, w, look, s, 1);
  lower.draw(g); if (s.sheet > 0.01) sheet.draw(g); upper.draw(g);
  if (s.section > 0.78) { const a = part(s.section, 0.78, 0.99); g.with({ alpha: a }, () => { lower.face(g); upper.face(g); sheet.band(g); }); }
  if (s.twig > 0.01) twig(g, w, look, s, 0);
  if (s.push > 0.01) forces(g, w, look, s, X);
  const on = (1 - part(s.section, 0, 0.5)) * (1 - part(s.twig, 0.1, 0.6)), spot = w.p([X, -THICK * (1 - part(s.pitch, 40, 88)), 0]);
  if (on > 0.01) g.circle(spot, 11 * Math.min(1.4, g.px * 1.5), { fill: look.cream, alpha: on, stroke: look.edge, width: 1.2 }).circle(spot, 7.4 * Math.min(1.4, g.px * 1.5), { fill: look.blue, alpha: on });
}
/** On a phone held upright the scissors are turned, tips up, as you would hold them. */
const leaning = (s, env) => (env.tall ? rad(s.lean) : 0);
const view = (g, s, env) => space(g ?? { px: 1, look: env.look }, { yaw: s.yaw - (env.tall ? 30 * (1 - s.section) * (1 - clamp(-s.lean / 28)) + 30 * s.upright : 0), pitch: Math.min(s.pitch, 89.9), at: [0, 0] });
/** From a blade's own coordinates to x and z. side 1 is the upper blade, near us, and -1 the lower one. */
const put = (open, side) => { const c = Math.cos(rad(open)), n = Math.sin(rad(open)); return ([x, v]) => [x * c - v * n, side * (x * n + v * c)]; };
const ring = (w, open) => { const [x, z] = put(open, -1)([-388, -147]); return w.p([x, 7, z]); };
/** Height of the upper blade's edge at x: above the sheet before the crossing, below it after. */
const edgeAt = (x, open) => x * Math.tan(rad(open)) - H / Math.cos(rad(open));
const upTo = (pts, lim) => { const out = []; pts.forEach((p, i) => { const o = pts[(i + pts.length - 1) % pts.length], a = p[0] <= lim, b = o[0] <= lim; if (a !== b) { const t = (lim - o[0]) / (p[0] - o[0]); out.push([lim, lerp(o[1], p[1], t)]); } if (a) out.push(p); }); return out; };
const dense = (pts) => pts.flatMap((p, i) => { const o = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(o[0] - p[0], o[1] - p[1]) / 24)); return range(n, (k) => [lerp(p[0], o[0], k / n), lerp(p[1], o[1], k / n)]); });

/** One blade with its handle. Bent sideways by the bow: it touches the other at the screw and at the crossing. */
function blade(w, look, s, X, side, end) {
  const to = put(s.open, side), xc = H / Math.tan(rad(Math.max(s.open, SHUT))), big = 0.6 + 27 * s.bow, off = side < 0 ? 4.6 * s.loose : 0;
  const bend = (x) => (x > 0 ? (big * 4 * x * (xc - x)) / (L * L) : 0), fine = (x) => 1 - 0.7 * smooth(part(x, 380, L)), y = (x, depth) => side * -(bend(x) + depth * fine(x)) + off; // depth 0 is the face that touches the other blade
  const plate = (pts, hole, d0, d1, color, gloss, extra) => {
    const near = side > 0 ? d1 : d0, far = side > 0 ? d0 : d1, P = (p, d) => { const [x, z] = to(p); return w.p([x, y(p[0], d), z]); }, loops = [pts, ...(hole ? [hole] : [])];
    return { outline: loops.map((q) => q.map((p) => P(p, (d0 + d1) / 2))), top: pts, P, near, far, draw(g) {
      loops.forEach((q, n) => { const area = q.reduce((t, p, i) => { const o = q[(i + 1) % q.length]; return t + p[0] * o[1] - o[0] * p[1]; }, 0); q.forEach((p, i) => { const o = q[(i + 1) % q.length], a = to(p), b = to(o); let nx = b[1] - a[1], nz = a[0] - b[0]; const f = (area > 0 ? 1 : -1) * side * (n ? -1 : 1), l = Math.hypot(nx, nz) || 1; nx *= f / l; nz *= f / l; if (nx * w.eye[0] + nz * w.eye[2] <= 0.01) return; const c = w.tone([nx, 0, nz], color, gloss); g.poly([P(p, near), P(o, near), P(o, far), P(p, far)], { fill: c, stroke: c, width: 0.8 }); g.line([[P(p, far), P(o, far)]], { stroke: look.edge, width: 1 }); }); });
      if (-w.eye[1] < 0.02) return void g.line([[...pts, pts[0]].map((p) => P(p, near))], { stroke: look.edge, width: 1 });
      const face = w.tone([0, -1, 0], color, gloss), a = P(pts.at(-1), near), b = P(pts[0], near);
      g.poly(loops.map((q) => q.map((p) => P(p, near))), { fill: extra?.fill?.(P, near, face) ?? face, stroke: look.edge, width: 1.4, rule: "evenodd" }); extra?.over?.(g, (p) => P(p, near), a, b);
    } };
  };
  const lim = (pts) => { if (end > L * 0.99) return pts; const inv = pts.map((p) => [to(p)[0], p]), out = []; inv.forEach(([x, p], i) => { const [ox, o] = inv[(i + inv.length - 1) % inv.length], a = x <= end, b = ox <= end; if (a !== b) { const t = (end - ox) / (x - ox); out.push([lerp(o[0], p[0], t), lerp(o[1], p[1], t)]); } if (a) out.push(p); }); return out; };
  const steel = plate(lim(dense(BLADE)), null, 0, THICK, look.steel, 0.5, {
    fill: (P, n, c) => w.g?.linear ? w.g.linear(P([200, 46], n), P([200, -H], n), side > 0 ? [[0, shade(c, 0.05)], [0.4, shade(c, 0.32)], [0.72, shade(c, 0.12)], [1, shade(c, -0.04)]] : [[0, shade(c, -0.3)], [1, shade(c, -0.12)]]) : c,
    over: (g, P) => { if (side < 0) return; const far = Math.min(L - 26, xc < 1 ? 0 : 1e4, end < L ? (end + 30 * Math.sin(rad(s.open))) / Math.cos(rad(s.open)) - 1 : 1e4), low = range(21, (i) => lerp(51, far, i / 20)); // the ground edge
      g.poly([...low.map((x) => P([x, -H])), ...[...low].reverse().map((x) => P([x, -H + 9 - 6 * part(x, 440, 540)]))], { fill: shade(look.steel, 0.62) }).line(low.map((x) => P([x, -H + 9 - 6 * part(x, 440, 540)])), { stroke: shade(look.steel, -0.35), width: 0.9 }); } });
  const turn = side > 0 ? GRIP : GRIP.map(([x, v]) => [x, v]), grip = plate(turn, HOLE, -8, 18, look.plum, 0.35, { over: (g, P) => { const hi = range(17, (i) => { const a = 3.5 + (i / 16) * 1.6; return P([-386 + 104 * Math.cos(a), -81 - side * 66 * Math.sin(a)]); }); g.line(hi, { stroke: shade(look.plum, 0.42), width: 2.4, alpha: 0.8 }); } });
  const bolt = plate(range(28, (i) => [14.5 * Math.cos((i / 28) * 6.2832), 14.5 * Math.sin((i / 28) * 6.2832)]), null, THICK, THICK + 7, look.brass, 0.4, { over: (g, P) => { g.line([P([-11, -7]), P([11, 7])], { stroke: shade(look.brass, -0.62), thick: 3.4, cap: "butt" }); } });
  const back = range(60, (i) => { const x = lerp(-96, L, i / 59), k = BLADE.findIndex((p) => p[0] >= x - 1e-6), b = BLADE[k], a = BLADE[Math.max(0, k - 1)]; return [x, a === b ? b[1] : lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))]; }).filter((p) => p[0] <= end);
  return { outline: [steel.outline[0], grip.outline, [...back.map((p) => steel.P(p, steel.near)), ...[...back].reverse().map((p) => steel.P(p, steel.far))]], draw(g) { if (side < 0) bolt.draw(g); grip.draw(g); steel.draw(g); if (side > 0) bolt.draw(g); },
    // where the blade is sliced through, looking back along the cut
    face(g) { const z0 = side * edgeAt(end, s.open), z1 = z0 + side * 62, yy = (d) => y(end, d), q = [[yy(0), z0], [yy(0), z1], [yy(THICK), z1], [yy(THICK), z0 + side * 7]].map(([a, z]) => w.p([end, a, z])); cut(g, look, q, look.steel, { gap: 1.5, slope: side * 0.7 }); } };
}
/** The sheet, split behind the crossing. The upper blade carries the near half down and the lower blade carries the far half up. */
function paper(w, look, s, X, end, away) {
  const slit = Math.max(X, s.slit), cutTo = Math.min(slit, end), dip = (x) => { const e = edgeAt(x, s.open); return [Math.min(0, e - SHEET / 2), Math.max(0, SHEET / 2 - e)]; }, right = Math.min(RIGHT, end), left = LEFT;
  const height = (x, y, near) => { const flat = 1 - smooth(part(away, 0, 500)); if (flat <= 0) return 0; const d = flat * dip(x)[near ? 0 : 1]; return d * Math.exp(-Math.abs(y) / (7 + Math.abs(d) * 2.4 + 90 * (1 - s.section))) - (near ? 60 * flat * (1 - s.section) * (1 - Math.exp(-((Math.max(0, slit - x) / 330) ** 2))) * Math.exp(-Math.abs(y) / 130) : 0); };
  const P = (x, y, near) => w.p([x + away, y, height(x, y, near)]), ys = range(26, (i) => WIDE * (i / 25) ** 2.4), xs = range(41, (i) => lerp(left, right, i / 40));
  const side = (near) => { const k = near ? -1 : 1; return [...xs.map((x) => P(x, 0, near)), ...ys.map((y) => P(right, k * y, near)), ...[...ys].reverse().map((y) => P(left, k * y, near))]; };
  const patch = (a, b, near) => { const k = near ? -1 : 1; return [...ys.map((y) => P(a, k * y, near)), ...[...ys].reverse().map((y) => P(b, k * y, near))]; };
  const hem = (near) => { const k = near ? -1 : 1; return [P(cutTo, 0, near), ...xs.filter((x) => x < cutTo).reverse().map((x) => P(x, 0, near)), ...ys.map((y) => P(left, k * y, near)), ...[...ys].reverse().map((y) => P(right, k * y, near))]; };
  return { outline: [side(true), side(false)],
    draw(g) {
      for (const near of [false, true]) {
        const pts = side(near), tone = near ? shade(look.cream, -0.05) : look.cream, q0 = w.p([CUT, 0, 0]), q1 = w.p([CUT, near ? -70 : 70, 0]);
        g.with({ at: [0, 3 * Math.min(1, g.px)] }, () => g.poly(pts, { fill: shade(look.cream, -0.5) })); g.poly(pts, { fill: tone });
        for (let x = 150; x < right; x += 128) g.poly(patch(x, Math.min(right, x + 64), near), { fill: near ? shade(look.mint, -0.05) : look.mint });
        if (near && slit > left) { const m = xs.filter((x) => x <= slit); if (m.length > 1) g.poly([...m.map((x) => P(x, 0, true)), P(cutTo, 0, true), ...[...m].reverse().map((x) => P(x, -34 * part(slit - x, 0, 60) - 0.1, true))], { fill: look.edge, alpha: 0.13 }); }
        g.line(hem(near), { stroke: look.edge, width: 1.2 });
      }
      if (s.section < 0.5) for (let x = 100; x < right; x += 36) if (x + 20 > slit) g.line([w.p([Math.max(x, slit) + away, 0, 0]), w.p([Math.min(right, x + 20) + away, 0, 0])], { stroke: look.ink, width: 2, alpha: 1 - 2 * s.section });
    },
    // the sliced sheet itself: whole, bent between the edges, torn, or folded into a gap
    band(g) {
      const [dn, up] = dip(end), gap = 4.6 * s.loose, torn = up - dn > 0.62 * SHEET, join = torn ? smooth(part(s.loose, 0.1, 0.8)) : 1, prof = (d, k) => range(40, (i) => { const y = 200 * (i / 39) ** 2.8; return [k > 0 ? y + gap : -y, d * Math.exp(-y / (7 + Math.abs(d) * 2.4))]; });
      const draw = (raw) => { let pts = raw.filter((p, i) => !i || i === raw.length - 1 || Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) > 0.12); for (let k = 0; k < 3; k++) pts = [pts[0], ...pts.slice(1).flatMap((p, i) => { const o = pts[i]; return [[lerp(o[0], p[0], 0.25), lerp(o[1], p[1], 0.25)], [lerp(o[0], p[0], 0.75), lerp(o[1], p[1], 0.75)]]; }), pts.at(-1)]; const q = pts.map((p) => w.p([end, ...p])), out = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + ((a[0] - b[0]) / l) * 1.5 * g.px, a[1] + ((a[1] - b[1]) / l) * 1.5 * g.px]; }; g.line([out(q[0], q[1]), ...q, out(q.at(-1), q.at(-2))], { stroke: look.edge, thick: SHEET + 3 * g.px, cap: "butt", join: "round" }).line(q, { stroke: shade(look.cream, 0.3), thick: SHEET, cap: "butt", join: "round" }); };
      const tongue = (k) => range(15, (i) => { const t = (i / 14) * 0.5 * join, u = k < 0 ? t : 1 - t; return [lerp(-0.1, gap + 0.1, smooth(u)), lerp(dn, up, u)]; }), A = [...prof(dn, -1)].reverse(), B = prof(up, 1);
      if (!torn) draw([...A.filter((p) => p[0] < -0.6), ...range(9, (i) => [lerp(-0.5, 0.5, (i + 0.5) / 9), lerp(dn, up, smooth((i + 0.5) / 9))]), ...B.filter((p) => p[0] > 0.6)]);
      else if (join >= 0.999) draw([...A, ...tongue(-1).slice(1), ...tongue(1).reverse().slice(1), ...B.slice(1)]);
      else { draw([...A, ...tongue(-1).slice(1)]); draw([...tongue(1).reverse(), ...B.slice(1)]); }
    } };
}
/** A twig held between the edges, as far in as they let it go. Its far end is drawn before the blades and its near end after them. */
const held = (open) => (H + TWIG) / Math.sin(rad(open));
function twig(g, w, look, s, far) {
  const k = 1 - s.twig, x = Math.min(held(s.open), 700) + 640 * smooth(part(k, 0, 0.55)), z = -1150 * smooth(part(k, 0.3, 1)), at = (a, r, y) => w.p([x + r * Math.cos(a), y, z + r * Math.sin(a)]), bark = shade(look.cork, -0.5), y0 = far ? 0 : -170, y1 = far ? 300 : 6;
  const a = w.p([x, y0, z]), b = w.p([x, y1, z]), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d], q = (t, k) => [lerp(a[0], b[0], t) + n[0] * k * TWIG, lerp(a[1], b[1], t) + n[1] * k * TWIG], up = n[0] + n[1] < 0 ? 1 : -1;
  const strip = (k0, k1) => [q(0, k0), q(1, k0), q(1, k1), q(0, k1)];
  if (!far) leaf(g, look, q(0.42, -up * 0.9), 0.62);
  g.poly(strip(-1, 1), { fill: bark }).poly(strip(up * 0.92, up * 0.3), { fill: shade(bark, 0.24) }).poly(strip(-up * 0.45, -up), { fill: shade(bark, -0.3) }).line([[q(0, 1), q(1, 1)], [q(0, -1), q(1, -1)]], { stroke: look.edge, width: 1.4 });
  g.line([[q(0.3, 0.7), q(0.46, 0.66)], [q(0.62, -0.1), q(0.84, -0.06)], [q(0.18, -0.5), q(0.4, -0.55)], [q(0.7, 0.42), q(0.9, 0.4)]], { stroke: shade(bark, -0.5), width: 1, alpha: 0.8 });
  if (far) return;
  const face = (r) => range(44, (i) => at((i / 44) * 6.2832, r * (1 + 0.03 * Math.sin((i / 44) * 18.85)), y0));
  g.poly(face(TWIG), { fill: bark, stroke: look.edge, width: 1.4 }).poly(face(TWIG - 3), { fill: shade(look.cork, 0.24) }); for (const r of [15.5, 11.4, 7.6, 4.2]) g.poly(face(r), { stroke: shade(look.cork, -0.36), width: 0.9 }); g.poly(face(1.5), { fill: shade(look.cork, -0.5) });
}
/** One leaf on a short stem, hanging from p */
function leaf(g, look, p, turned) {
  g.with({ at: p, rot: turned }, () => {
    const top = range(21, (i) => [22 + 5.1 * i, -27 * Math.sin((i / 20) * Math.PI) ** 0.8 * (1 - 0.25 * (i / 20))]), low = [...top].reverse().map(([x, y]) => [x, -y * 0.92]);
    g.line([[-6, -2], [10, 1], [24, 0]], { stroke: look.edge, thick: 5.4 }).line([[-6, -2], [10, 1], [24, 0]], { stroke: shade(look.cork, -0.35), thick: 3 });
    g.poly([...top, ...low], { fill: look.mint, stroke: look.edge, width: 1.4 }).poly([...low, [22, 0], [124, 0]], { fill: shade(look.mint, -0.2) });
    g.line([[22, 0], [122, 0]], { stroke: shade(look.mint, -0.55), width: 1.2 }).line(range(5, (i) => [[36 + i * 16, 0], [50 + i * 16, -15 + i * 1.6]]).concat(range(5, (i) => [[36 + i * 16, 0], [50 + i * 16, 14 - i * 1.6]])), { stroke: shade(look.mint, -0.5), width: 0.8 });
    g.poly([...top, ...low], { stroke: look.edge, width: 1.4 });
  });
}
/** The squeeze of the hand, and what it becomes at the cut: as many times larger as the handle is longer. Where the two are equal, all the arrows are blue. */
function forces(g, w, look, s, X) {
  const F = 58, x = s.twig > 0.5 ? held(s.open) : X, out = (F * ARM) / x, r = s.twig > 0.5 ? TWIG : 0, same = smooth(1 - clamp(Math.abs(ARM / x - 1) / 0.09));
  for (const side of [1, -1]) {
    const [hx, hz] = put(s.open, side)([-388, -31]), tip = [hx, side > 0 ? -8 : 8, hz], k = -side; // the hand pushes each ring toward the middle
    g.arrow(w.p([tip[0], tip[1], tip[2] + k * F]), w.p(tip), { stroke: mix(look.cream, look.blue, same), thick: 12, alpha: s.push });
    g.arrow(w.p([x, -THICK - 1, side * (r + out)]), w.p([x, -THICK - 1, side * (r + 1)]), { stroke: look.blue, thick: 12, alpha: s.push });
  }
}
