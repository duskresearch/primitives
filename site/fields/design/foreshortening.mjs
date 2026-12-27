import { clamp, lerp, phase, rad, range, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

// One six-sided pencil with ten equal stripes, turned for real. x runs right, y down the page and t toward the eye.
// A sharpened pencil is a cone cut into a six-sided bar. It has no hollows, so what faces away from the eye is all there is to hide.
const L = 400, R = 24, TAPER = 0.24, LEAD = 6.6, N = 10, HALF = L / 2, LIGHT = [-0.46, -0.6, 0.655];
const hexR = (a) => (R * Math.cos(Math.PI / 6)) / Math.cos(((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); // corners at 0, 60, 120 degrees
const cutAt = (a) => L - hexR(a) / TAPER, STRIPE = cutAt(Math.PI / 6) / N;
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** turn: degrees toward you. roll: which way the point goes on the page. near: how close the eye is (0 is far off). above: 0 in front, 1 overhead. */
function pose({ turn, roll, near, above, piv = 0, spin = 0, drop = 0 }) {
  const a = rad(turn), r = rad(roll), h = rad(90 * above), ca = Math.cos(a), sa = Math.sin(a), cr = Math.cos(r), sr = Math.sin(r), ch = Math.cos(h), sh = Math.sin(h), n = near / 1000;
  const see = ([x, y, t]) => [x, y * ch + t * sh, t * ch - y * sh], out = ([x, y, t]) => see([x * cr - y * sr, x * sr + y * cr, t]);
  const d = out([ca, 0, sa]), u = out([0, 1, 0]), v = out([-sa, 0, ca]), tail = [lerp(-HALF * d[0], -HALF, piv), lerp(-HALF * d[1], 0, piv) + drop, lerp(-HALF * d[2], 0, piv)];
  const at = (t, rr, f) => { const q = f + spin, c = Math.cos(q) * rr, s = Math.sin(q) * rr; return [0, 1, 2].map((i) => tail[i] + d[i] * t + u[i] * c + v[i] * s); };
  const page = ([x, y, t]) => { const m = 1 / Math.max(0.12, 1 - t * n); return [x * m, y * m]; }, normal = (f, k = 0) => { const q = f + spin, c = Math.cos(q), s = Math.sin(q), l = Math.hypot(1, k); return [0, 1, 2].map((i) => (u[i] * c + v[i] * s + d[i] * k) / l); };
  return { at, page, normal, d, p: (t, rr = 0, f = 0) => page(at(t, rr, f)), faces: (nn, q) => dot3(nn, [-q[0] * n, -q[1] * n, 1 - q[2] * n]) > 0, tip: page(at(L, 0, 0)), tail: page(at(0, 0, 0)) };
}
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function hull(pts) { const q = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && cross(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(q), ...half(q.reverse())]; }

function pencil(g, look, P, o = {}) {
  const { wall = 170, reach = 1, soft = 1 } = o, px = g.px, body = [], six = Math.PI / 3;
  for (let j = 0; j < 6; j++) body.push(P.at(0, R, j * six)); for (let j = 0; j < 48; j++) { const f = (j * six) / 8; body.push(P.at(cutAt(f), hexR(f), f)); } for (let j = 0; j < 12; j++) body.push(P.at(L - 1.2 / TAPER, 1.2, (j * Math.PI) / 6), P.at(L - LEAD / TAPER, LEAD, (j * Math.PI) / 6));
  // the page itself is a wall behind the pencil, and the lamp stands up on the left: the shadow is every point slid along the light
  const veils = wall > 60 ? 12 : 5; for (let i = 0; i < veils; i++) { const k = lerp(1.08, 0.94, i / (veils - 1)), a = 1 - 0.7 ** (1 / veils); g.poly(hull(body.map(([x, y, t]) => { const l = Math.max(0, t + wall) * reach * k; return [x + l * 0.5, y + l * 0.62]; })), { fill: look.shadow, alpha: a * soft }); }
  const tone = (color, n, gloss) => { const l = dot3(n, LIGHT), h = Math.max(0, l) ** 7 * gloss; return shade(color, clamp(l < 0 ? -0.3 + l * 0.28 : -0.3 + l * 0.46, -0.6, 0.3) + h); };
  const wood = mix(look.paper, look.brass, 0.36), size = Math.hypot(P.p(L * 0.7, R, 0)[0] - P.p(L * 0.7, R, Math.PI)[0], P.p(L * 0.7, R, 0)[1] - P.p(L * 0.7, R, Math.PI)[1]) / px;
  if (P.faces(P.d.map((q) => -q), P.at(0, 0, 0))) g.poly(range(6, (j) => P.p(0, R, j * six)), { fill: shade(look.enamel, -0.3), stroke: look.edge, width: 1 });
  for (let j = 0; j < 6; j++) {
    const a = j * six, b = a + six, n = P.normal(a + six / 2); if (!P.faces(n, P.at(L / 2, R * 0.866, a + six / 2))) continue;
    for (let k = 0; k < N; k++) {
      const t0 = k * STRIPE, end = k === N - 1 ? range(13, (i) => { const f = lerp(b, a, i / 12); return P.p(cutAt(f), hexR(f), f); }) : [P.p(t0 + STRIPE, R, b), P.p(t0 + STRIPE, R, a)], c = tone(k % 2 ? look.enamel : look.yellow, n, 0.16);
      g.poly([P.p(t0, R, a), P.p(t0, R, b), ...end], { fill: c, stroke: c, width: 0.6 });
    }
    // lacquer: a soft streak of lamp light along the flats that look up at it
    const l = dot3(n, LIGHT); if (l > 0.45) { const w = (f, t) => P.p(t, hexR(f), f), f0 = a + six * 0.18, f1 = a + six * 0.42; g.poly([w(f0, 3), w(f1, 3), w(f1, cutAt(f1) - 5), w(f0, cutAt(f0) - 5)], { fill: look.paper, alpha: 0.5 * phase(l, 0.45, 0.9) }); }
    g.line([[P.p(0, R, a), P.p(cutAt(a), R, a)], [P.p(0, R, b), P.p(cutAt(b), R, b)]], { stroke: look.edge, width: 0.9, alpha: 0.6 });
    g.line(range(N - 1, (k) => [P.p((k + 1) * STRIPE, R, a), P.p((k + 1) * STRIPE, R, b)]), { stroke: look.edge, width: 0.7, alpha: 0.45 });
  }
  // the sharpened end: bare wood, then the red lead
  const M = 60, step = (Math.PI * 2) / M, lead0 = L - LEAD / TAPER;
  for (let i = 0; i < M; i++) {
    const a = i * step, b = a + step, n = P.normal(a + step / 2, TAPER); if (!P.faces(n, P.at(lead0, LEAD, a + step / 2))) continue;
    const c = tone(wood, n, 0.05), r = tone(look.red, n, 0.3);
    g.poly([P.p(cutAt(a), hexR(a), a), P.p(cutAt(b), hexR(b), b), P.p(lead0, LEAD, b), P.p(lead0, LEAD, a)], { fill: c, stroke: c, width: 0.8 });
    if (size > 34 && i % 3 === 0) { const u = 0.1 + 0.4 * ((i * 7) % 11) / 11, q = (t) => { const rr = lerp(hexR(a), LEAD, t); return P.p(L - rr / TAPER, rr, a); }; g.line([q(u), q(u + 0.32)], { stroke: shade(wood, -0.4), width: 0.9, alpha: 0.4 }); }
    g.poly([P.p(lead0, LEAD, a), P.p(lead0, LEAD, b), P.p(L - 1.2 / TAPER, 1.2, b), P.p(L - 1.2 / TAPER, 1.2, a)], { fill: r, stroke: r, width: 0.8 });
    g.line([P.p(cutAt(a), hexR(a), a), P.p(cutAt(b), hexR(b), b)], { stroke: look.edge, width: 1 }).line([P.p(lead0, LEAD, a), P.p(lead0, LEAD, b)], { stroke: look.edge, width: 0.8, alpha: 0.6 });
  }
  if (P.faces(P.d, P.at(L, 0, 0))) g.poly(range(12, (i) => P.p(L - 1.2 / TAPER, 1.2, (i * Math.PI) / 6)), { fill: shade(look.red, 0.22) });
  g.poly(hull(body.map(P.page)), { stroke: look.edge, width: clamp(size / 40, 0.9, 1.7) });
}
/** up: on a phone the pencil hangs point down where that gives it more room. */
const main = (s, up = 0) => pose({ turn: s.turn, roll: s.roll + 90 * up, near: s.near, above: s.above, piv: s.piv, spin: 0.26 });

export default {
  ask: "Why does a pencil pointing at you look so short?",
  opening: { turn: 0, roll: 0, near: 0, above: 0, piv: 0, fan: 0, bar: 0, by: 120, legs: 0, up: 0 },
  frame: [-250, -160, 500, 310], tall: [-215, -220, 430, 460],
  title: { set: { turn: 62, roll: 27, near: 2.7 }, frame: [-215, -92, 400, 250], tall: [-95, -110, 270, 330], at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "From the side, you see the whole pencil: ten stripes and a point.", at: "bl", set: { up: 1 }, frame: [-235, -130, 470, 250], tall: [-95, -212, 210, 450] },
    { say: "Turn the point toward you. All ten stripes are still there, squeezed into half the length.", at: "tl", room: [0, 0, 1, 1], set: { turn: 60, bar: 1, up: 1 }, frame: [-240, -130, 480, 300], tall: [-158, -230, 270, 460] },
    { say: "From above, the pencil is as long as ever. Part of its length reaches across and part reaches toward you. You only see the part that reaches across.", at: "r", set: { turn: 60, above: 1, piv: 1, bar: 1, by: 440, legs: 1 }, frame: [-250, -60, 480, 560], tall: [-235, -70, 470, 580] },
    { say: "Turn it 15 degrees at a time. The first turn takes away almost nothing. The last two take away half the length.", at: "l", set: { fan: 1, piv: 1 }, frame: [-265, -45, 520, 485], tall: [-274, -45, 548, 860] },
    { say: "Point it straight at you and the length is gone. Only the shadow still tells.", at: "bl", room: [0, 0, 1, 1], size: "l", set: { turn: 90, roll: 0, near: 1.6, fan: 2 }, frame: [-118, -42, 190, 118], tall: [-48, -90, 96, 200] },
    { say: "Up close the point swells and the stripes crowd together behind it. Your eye makes a flat picture. Length that runs across it has room, and length that runs toward you has none.", at: "l", set: { turn: 66, roll: 152, near: 3.1, fan: 2 }, frame: [-160, -62, 235, 170], tall: [-165, -100, 240, 260] },
  ],
  play: { say: "The red line is as long as the pencil looks. Aim the pencil so that it looks half as long.", at: "tl", room: [0, 0, 1, 1], set: { turn: 34, roll: -31, near: 0.9, bar: 1, by: 225, fan: 2 }, frame: [-320, -265, 640, 530], tall: [-228, -300, 456, 600] },
  handles: [{ keys: ["turn", "roll"], ranges: [[0, 90], [-360, 360]], label: ["How far the pencil turns toward you, in degrees", "Which way the pencil points on the page, in degrees"], from: 7, value: (s) => { const P = main(s); const x = P.tip[0] - P.tail[0], y = P.tail[1] - P.tip[1], side = Math.abs(x) > 2.4 * Math.abs(y) ? "" : y > 0 ? "up" : "down", way = `${side}${Math.abs(y) > 2.4 * Math.abs(x) ? "" : `${side && " and "}${x > 0 ? "to the right" : "to the left"}`}`, long = `Turned ${Math.round(s.turn)} degrees toward you, the pencil looks ${Math.round((100 * Math.hypot(x, y)) / L)} percent as long as it is`; return [long, `The tip points ${way} on the page. ${long}`]; }, at: (s) => main(s).tip, drag: (p, s) => {
    const want = Math.hypot(...p), len = (t) => (HALF * Math.cos(rad(t))) / (1 - (HALF * Math.sin(rad(t)) * s.near) / 1000); let best = 90, d = 1e9; for (let t = 90; t >= 0; t -= 0.5) { const e = Math.abs(len(t) - want); if (e < d - 1e-6) { d = e; best = t; } }
    if (want < 4) return { turn: 90 }; let r = (Math.atan2(p[1], p[0]) * 180) / Math.PI; while (r - s.roll > 180) r -= 360; while (r - s.roll < -180) r += 360; return { turn: best, roll: Math.abs(r) > 360 ? r % 360 : r };
  } }],
  strip: [1, 2, 4, 5],
  draw(g, s, { look, view, tall }) {
    const up = tall ? s.up : 0, rot = rad(90 * up), lie = ([x, y]) => [x * Math.cos(rot) + y * Math.sin(rot), y * Math.cos(rot) - x * Math.sin(rot)];
    g.flood(look.ground); const P = main(s, up), [x0, , , y1] = view, inkRed = look.red;
    // the strip of paper keeps two lines: how long the pencil is, and how long it looks
    if (s.bar > 0.01) g.with({ rot }, () => {
      const tip = lie(P.tip), tail = lie(P.tail), y = lerp(lerp(y1, -x0, up) + 60, s.by, phase(s.bar, 0.35, 1)), fall = lie([5, 7]), len = lerp(Math.hypot(tip[0] - tail[0], tip[1] - tail[1]), Math.abs(tip[0] - tail[0]), clamp(s.above * 8)), mid = clamp((tip[0] + tail[0]) / 2, -HALF + len / 2, Math.max(-HALF + len / 2, HALF - len / 2)), a = mid - len / 2, b = mid + len / 2;
      g.poly([[-222, y - 13], [222, y - 13], [222, y + 25], [-222, y + 25]].map(([x, q]) => [x + fall[0], q + fall[1]]), { fill: look.shadow, alpha: 0.26 }).rect(-222, y - 13, 444, 38, { fill: g.linear([-222, 0], [222, 0], [[0, shade(look.paper, 0.2)], [1, shade(look.paper, -0.05)]]), stroke: look.edge, width: 1.1 });
      g.line(range(N + 1, (i) => [[-HALF + (i * L) / N, y + 25], [-HALF + (i * L) / N, y + (i % 5 ? 18 : 14)]]), { stroke: look.edge, width: 1 }).line([[-HALF, y + 3], [HALF, y + 3]], { stroke: mix(look.paper, look.red, 0.24), thick: 9, cap: "butt" });
      if (len > 0.5) g.line([[a, y + 3], [b, y + 3]], { stroke: inkRed, thick: 9, cap: "butt" });
      const drop = s.bar * (1 - clamp(Math.abs(s.roll) / 8)); if (drop > 0.01) g.line([[tail, [tail[0], y - 13]], [[tip[0], tip[1] + 4], [tip[0], y - 13]]].map(([p, q]) => [p, [q[0], lerp(p[1], q[1], phase(drop, 0.4, 1))]]), { stroke: look.cyan, width: 2.2 });
    });
    // seen from above: the quarter circle the point swings through, and the two parts of the length
    if (s.legs > 0.01) { const k = phase(s.above, 0.7, 1) * s.legs, tip = P.tip, aim = Math.atan2(tip[1], tip[0] + HALF); if (k > 0.01) { g.arc([-HALF, 0], L, lerp(aim, 0, k), lerp(aim, Math.PI / 2, k), { stroke: look.edge, width: 1.4, dash: [2, 7], cap: "round" }); g.line(upto([[-HALF, 0], [tip[0], 0], tip], k), { stroke: look.edge, width: 1.4 }); g.label("across", [(tip[0] - HALF) / 2, -16], { size: 20, italic: true, serif: true, alpha: phase(k, 0.7, 1) }).label("toward you", [tip[0] + 14, tip[1] * 0.42], { size: 20, italic: true, serif: true, anchor: "start", alpha: phase(k, 0.7, 1) }); } }
    // six more pencils ride up from below the page, each turned 15 degrees more than the last, and leave the same way
    if (s.fan > 0.002 && s.fan < 1.998) {
      const ROW = tall ? 128 : 64, off = y1 + 70, one = (i) => pose({ turn: 15 * i, roll: 0, near: 0, above: 0, piv: 1, spin: 0.26, drop: ROW * i + off * (1 - phase(s.fan, 0.3 + i * 0.03, 0.8 + i * 0.03)) + off * phase(s.fan, 1.02, 1.6) });
      for (let i = 6; i > 0; i--) pencil(g, look, one(i), { wall: 26, reach: 0.12, soft: 0.8 }); const a = phase(s.fan, 0.93, 1) * (1 - phase(s.fan, 1, 1.08));
      if (a > 0) for (let i = 0; i < 7; i++) { const q = one(i); g.label(`${i * 15}°`, [-HALF - 34, ROW * i + 2], { size: 15, alpha: a, anchor: "end", color: look.soft }); if (i < 6) g.label(`${Math.round(100 * Math.cos(rad(15 * i)))}%`, [q.tip[0] + 12, ROW * i + 2], { size: 17, bold: true, alpha: a, anchor: "start" }); }
    }
    const f = phase(s.fan, 0, 0.6) * (1 - phase(s.fan, 1, 1.6)); pencil(g, look, P, { wall: lerp(150, 26, f), reach: lerp(lerp(lerp(1, 0.45, s.bar), 0.4, s.above), 0.12, f), soft: lerp(1, 0.8, f) });
    // the two lines run from the middle of the back end, so they are seen through the pencil, and from the point
    if (s.bar > 0.01) { const a = phase(s.bar * (1 - clamp(Math.abs(s.roll) / 8)), 0.4, 0.8); if (a > 0.01) g.with({ rot }, () => { const [x, y] = lie(P.tail); g.line([[x, y], [x, y + lerp(R, 2 * R, s.above)]], { stroke: look.edge, width: 1.5, dash: [5, 4], alpha: a }).circle([x, y], 3.6, { fill: look.paper, stroke: look.edge, width: 1.3, alpha: a }); }); }
  },
  notes: {
    answer: "Your eye makes a flat picture. A length that lies across your view fills that picture end to end. Turn it toward you and less of it reaches across, so it takes up less room, while its thickness stays the same. Pointing straight at you, it shows no length at all, only its near end. Artists call this foreshortening.",
    meet: [["Pointing posters", "In army posters from the First World War a finger aims straight out at you. The arm behind it is squeezed to almost nothing, and that is what makes it seem to leave the paper."], ["Mantegna's dead Christ", "Andrea Mantegna painted the body lying with its feet toward us, probably in the early 1480s. From head to foot it takes up hardly more room than it does from hand to hand. The painting hangs in Milan."], ["Words on the road", "Road letters are painted far taller than they are wide. From the driver's seat they shrink back to a normal shape."], ["Life drawing", "Ask someone to draw an arm reaching at them and many draw it too long, because they know how long an arm is. Measuring with a pencil at arm's length fixes it."]],
    number: ["60°", "Turn a stick this far toward you and it looks half as long. The first 30 degrees take away only 13 percent."],
    wrong: ["Turn it halfway toward you and it looks half as long.", "Halfway is 45 degrees, and it still looks 71 percent as long. Most of the shortening comes in the second half of the turn."],
    about: { name: "Foreshortening", wiki: "https://en.wikipedia.org/wiki/Perspective_(graphical)#Foreshortening" }, see: ["cinema/forced-perspective", "design/vanishing-point", "mathematics/sine-wave"],
  },
};
