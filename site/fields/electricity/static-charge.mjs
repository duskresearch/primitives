// A balloon, a head of dry hair, and the few electrons that change sides where they touch. Every strand is followed from its root,
// a step at a time, along the sum of its weight, the push of its neighbors and the pull of the balloon.
import { TAU, clamp, hash, lerp, phase, range, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { electron, hole, ion } from "./parts.mjs";

const H = [8, -66], RX = 80, RY = 76, R = 92, GAP0 = 9, TOP = H[1] - RY - GAP0; // the skull, the balloon, and the height where they touch
const FACE = through([[-20, -139], [-46, -126], [-65, -106], [-75, -84], [-77, -66], [-74, -52], [-74, -45], [-80, -34], [-89, -20], [-93, -12], [-91, -6], [-84, -3], [-81, 1], [-85, 7], [-87, 13], [-82, 18], [-80, 20], [-84, 25], [-83, 31], [-75, 36], [-75, 43], [-78, 52], [-73, 62], [-62, 67], [-46, 69], [-33, 75], [-28, 90], [-29, 112], [-40, 150]], 6);
const HEAD = [...FACE, ...through([[70, 150], [50, 112], [42, 74], [46, 40], [62, 6], [82, -28], [87, -66], [76, -106], [46, -134], [8, -142], [-20, -139]], 6)];
const BODY = [...through([[-38, 104], [-50, 122], [-70, 150], [-88, 196], [-98, 260], [-100, 420], [-98, 1000]], 8), ...through([[196, 1000], [190, 420], [184, 300], [166, 216], [128, 160], [82, 128], [54, 100]], 8)];
const CAP = [...through([[-44, -127], [-58, -112], [-47, -90], [-40, -68], [-30, -52], [-24, -34], [-17, -20], [-10, -34], [6, -44], [20, -34], [22, -12], [27, 0], [33, 9], [41, 10]], 6), ...range(40, (i) => { const a = lerp(64, -128, i / 39) * (Math.PI / 180); return [H[0] + (RX + 1) * Math.cos(a), H[1] + (RY + 1) * Math.sin(a)]; })];
const EAR = through([[-6, -22], [-7, -36], [4, -45], [16, -40], [18, -26], [11, -14], [6, -3], [-2, -2], [-6, -12]], 6, true);
const inside = (p, shape) => { let c = false; for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) { const [a, b] = shape[i], [d, e] = shape[j]; if (b > p[1] !== e > p[1] && p[0] < ((d - a) * (p[1] - b)) / (e - b) + a) c = !c; } return c; };

// ---- Roots: some along the outline of the skull, the rest all over the side that faces us.
const ROOTS = range(900, (i) => { const rim = i % 3 === 0, a = lerp(-128, 50, hash(i, 1)) * (Math.PI / 180), q = rim ? 0.985 : Math.sqrt(hash(i, 2)); return { i, rim, a, q, at: [H[0] + RX * q * Math.cos(a), H[1] + RY * q * Math.sin(a)] }; }).filter((r) => inside(r.at, CAP)).slice(0, 390);
const STEPS = 27;
function strand(r, B, e) {
  const { i, a, q } = r, weight = lerp(0.5, 1.55, hash(i, 3) ** 1.3), L = lerp(175, 236, hash(i, 4)), h = L / STEPS, off = 1 + 7 * hash(i, 5), keep = i % 5 < 2 ? lerp(0.72, 0.98, hash(i, 6)) : 1.01, out = unit([Math.cos(a) * RY, Math.sin(a) * RX]);
  const rest = unit([lerp(0.8, -out[1], q ** 4), lerp(0.62, out[0], q ** 4)]), sway = (hash(i, 7) - 0.5) * 0.9;
  let p = r.at, d = unit([lerp(rest[0], out[0] + sway * 0.5, e), lerp(rest[1], out[1], e)]); const pts = [p];
  for (let k = 0; k < STEPS; k++) {
    const b = [B[0] - p[0], B[1] - p[1]], db = Math.hypot(...b), o = unit([p[0] - H[0], (p[1] - H[1]) * 1.05]), pull = 1.75 * Math.min(2.2, (205 / db) ** 2) * e, push = 0.95 * e;
    const f = [1.15 * clamp((44 - p[0]) / 55) * (1 - e) + (pull * b[0]) / db + push * (o[0] - o[1] * sway), weight + (pull * b[1]) / db + push * (o[1] + o[0] * sway)];
    d = unit([d[0] + f[0] * 0.3, d[1] + f[1] * 0.3]);
    let n = [p[0] + d[0] * h, p[1] + d[1] * h];
    // the balloon is solid: hair that reaches it lies along it
    const c = [n[0] - B[0], n[1] - B[1]], dc = Math.hypot(...c), Rk = R * keep + 1; if (dc < Rk) { n = [B[0] + (c[0] / dc) * Rk, B[1] + (c[1] / dc) * Rk]; const g = unit([n[0] - p[0], n[1] - p[1]]); d = g; }
    // and so is the head
    if (r.rim) { const o2 = off * phase(k, 0, 9), x = (n[0] - H[0]) / (RX + o2), y = (n[1] - H[1]) / (RY + o2), m = Math.hypot(x, y); if (m < 1) { n = [H[0] + (x / m) * (RX + o2), H[1] + (y / m) * (RY + o2)]; const g = [n[0] - p[0], n[1] - p[1]], l = Math.hypot(...g); if (l > 0.5) d = [g[0] / l, g[1] / l]; } }
    p = n; pts.push(p);
  }
  return pts;
}

const KEEP = 24; // electrons drawn on the balloon, and places left empty in the hair
const MARKED = range(KEEP, (j) => Math.floor(((j + 0.5) / KEEP) * ROOTS.length));
const SPOTS = range(KEEP, (i) => { const r = Math.sqrt((i + 0.6) / KEEP), a = i * 2.39996; return [R * 0.66 * r * Math.cos(a), R * (0.5 + 0.36 * r * Math.sin(a))]; });
/** Where the balloon is: at the numbers, or rubbing over the crown. */
function balloonAt(s, env) {
  const D = env.since?.rub ?? Infinity, w = D < 3 ? phase(D, 0, 0.5) * (1 - phase(D, 2.4, 3)) : 0, k = Math.max(phase(s.rub, 0.5, 1), w), a = -Math.PI / 2 + 0.05 + 0.42 * Math.sin(env.t * 5.2), nx = Math.cos(a), ny = Math.sin(a);
  const m = Math.hypot(s.bx - H[0], s.by - H[1]) || 1, far = env.hands ? Math.max(1, (RY + 24 + R) / m) : 1, bx = H[0] + (s.bx - H[0]) * far, by = H[1] + (s.by - H[1]) * far;
  return [lerp(bx, H[0] + (RX + GAP0 + R) * nx, k), lerp(by, H[1] + (RY + GAP0 + R) * ny, k)];
}
function balloon(g, K, [x, y]) {
  const skin = range(97, (i) => { const a = (i / 96) * TAU, u = Math.max(0, -Math.sin(a)), r = R * (1 + 0.13 * u ** 5); return [x + r * Math.cos(a), y + r * Math.sin(a)]; }), top = y - R * 1.13, c = K.teal;
  g.line([[x, top - 8], [x + 1.5, top - 200], [x + 6, top - 2400]], { stroke: K.porcelain, width: 1.1, alpha: 0.75 });
  g.poly([[x - 3, top + 2], [x - 9, top - 11], [x, top - 8], [x + 9, top - 12], [x + 3, top + 2]], { fill: shade(c, 0.05), stroke: K.edge, width: 1.1 });
  g.poly(skin, { fill: g.radial([x, y], R * 1.16, [[0, shade(c, 0.36)], [0.36, shade(c, 0.08)], [0.78, shade(c, -0.3)], [1, shade(c, -0.52)]], [x - R * 0.42, y - R * 0.5]), stroke: K.edge, width: 1.4 });
  g.with({ clip: skin }, () => {
    g.arc([x, y], R * 0.95, 0.15, 1.35, { stroke: shade(c, 0.35), thick: 3, alpha: 0.35, cap: "round" });
    const win = (a0, a1, r0, r1) => [...range(13, (i) => { const a = lerp(a0, a1, i / 12); return [x + R * r0 * Math.cos(a), y + R * r0 * Math.sin(a)]; }), ...range(13, (i) => { const a = lerp(a1, a0, i / 12), q = r0 - (r0 - r1) * Math.sin((Math.PI * i) / 12); return [x + R * q * Math.cos(a), y + R * q * Math.sin(a)]; })];
    g.poly(win(-2.98, -2.2, 0.84, 0.62), { fill: K.ink, alpha: 0.42 }).poly(win(2.98, 3.2, 0.84, 0.72), { fill: K.ink, alpha: 0.22 });
  });
}

// ---- Close up: the atoms on both sides of the place where rubber meets hair.
const A = 0.42, ROW = 0.364, HAIR = 3, HILL = (x) => x * x / 158, HOLLOW = (x) => x * x / 184, GOERS = [-13, -9, -6, -3, 0, 2, 5, 8, 12];
function atoms(g, K, s, B, a) {
  const lean = B[0] - H[0], y0 = TOP + 0.03, yb = B[1] + R, r = 0.172, e = 0.074, v = g.env.view, see = (x, y) => x > v[0] - 0.3 && x < v[2] + 0.3 && y > v[1] - 0.3 && y < v[3] + 0.3;
  const xs = range(81, (i) => Math.sign(i - 40) * 100 * ((i - 40) / 40) ** 2), band = (y, bend, h) => [...xs.map((x) => [H[0] + x, y + bend(x)]), ...xs.map((x) => [H[0] - x, y + bend(x) + h])];
  g.poly(band(y0, HILL, HAIR), { fill: g.linear([0, y0], [0, y0 + HAIR], [[0, mix(K.copper, K.edge, 0.42)], [0.3, mix(K.copper, K.edge, 0.62)], [0.62, mix(K.copper, K.ground, 0.9)], [1, K.ground]]), stroke: K.edge, width: 1.6, alpha: a });
  g.poly(band(yb, (x) => -HOLLOW(x - lean), -9), { fill: g.linear([0, yb - 9], [0, yb], [[0, alpha(K.teal, 0)], [0.72, mix(K.teal, K.edge, 0.78)], [1, mix(K.teal, K.edge, 0.45)]]), alpha: a });
  const at = (side, j, c) => { const x = (c + (j % 2) / 2 + (side ? 0.25 : 0)) * A; return [H[0] + x, side ? yb - HOLLOW(x - lean) - 0.22 - j * ROW : y0 + HILL(x) + 0.22 + j * ROW]; }, held = ([x, y]) => [x + 0.13, y + 0.11];
  for (const side of [1, 0]) for (let j = side ? 8 : 7; j >= 0; j--) for (let c = -34; c <= 34; c++) {
    const p = at(side, j, c); if (!see(...p)) continue; const deep = a * (1 - phase(Math.abs(p[0] - H[0]), 5, 13.5)) * clamp(1.22 - j * (side ? 0.17 : 0.2)); // the light falls off with depth
    ion(g, K, p, r, { color: side ? shade(K.teal, 0.12) : K.copper, a: deep }); const went = !side && j === 0 && GOERS.includes(c);
    if (went) hole(g, K, held(p), e * 1.06, { a }); else electron(g, K, held(p), e, { a: deep, glow: 0 });
  }
  GOERS.forEach((c, i) => { const u = phase(s.q, 0.06 + 0.075 * i, 0.4 + 0.075 * i), p = held(at(0, 0, c)), t = at(1, 0, c), q = [t[0] - 0.19, t[1] + 0.13], x = lerp(p[0], q[0], u) + 0.16 * Math.sin(Math.PI * u) * (i % 2 ? 1 : -1); electron(g, K, [x, lerp(p[1], q[1], u)], e * (1 + 0.25 * u), { a, glow: 0.4 + 0.6 * u }); });
}

const WHOLE = { room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] }; // the place where they touch stays in the middle of the page, so the camera can fall into it and back out
const OFF = { bx: H[0], by: TOP - R };
export default {
  live: true, still: 0.22,
  ask: "Why does hair reach for a balloon that has been rubbed on it?",
  opening: { ...OFF, rub: 0, q: 0, free: 0 },
  frame: [-110, -350, 420, 560], tall: [-125, -365, 430, 560],
  title: { set: { bx: 196, by: -236, q: 1, free: 1 }, frame: [-112, -361, 412, 529], tall: [-112, -346, 408, 520], room: [0.472, 0.089, 0.917, 1] },
  beats: [
    { say: "A balloon slides back and forth\nover dry hair. The hair lies flat.", set: { rub: 1 }, frame: [H[0] - 320, TOP - 200, 640, 400], tall: [H[0] - 148, TOP - 320, 296, 640], ...WHOLE, at: "bl" },
    { say: "Up close, both are made of atoms. The middle of an atom is plus, and its electrons, the yellow beads, are minus. There are as many of one as of the other, so nothing shows.", set: {}, frame: [H[0] - 3.4, TOP - 2.125, 6.8, 4.25], tall: [H[0] - 1.9, TOP - 4.1, 3.8, 8.2], ...WHOLE, at: "bl" },
    { say: "Rubber holds on to electrons harder than hair does. Where the two touch, a few electrons change sides.", set: { q: 1 }, frame: [H[0] - 2.1, TOP - 1.3, 4.2, 2.6], tall: [H[0] - 1.35, TOP - 2.9, 2.7, 5.8], ...WHOLE, at: "bl" },
    { say: "Pull them apart, and the balloon keeps those electrons. Charge can't flow through dry hair, so the empty places stay empty. Each one is a plus.", set: { q: 1, by: TOP - R - 1.45 }, frame: [H[0] - 3.7, TOP - 3.02, 7.4, 4.6], tall: [H[0] - 1.9, TOP - 4.8, 3.8, 8.2], ...WHOLE, at: "l" },
    { say: "Every strand is\nnow plus, and plus\npushes plus away.", size: "l", set: { q: 1, free: 1, by: -1000 }, frame: [H[0] - 438, TOP - 238, 760, 475], tall: [H[0] - 222, TOP - 480, 444, 960], ...WHOLE, at: "bl" },
    { say: "Plus and minus pull together. The balloon is carrying the electrons this hair lost, and the hair reaches out for them.", set: { q: 1, free: 1, bx: 178, by: -268 }, frame: [-112, -372, 400, 540], tall: [-120, -378, 410, 560], at: "l" },
  ],
  play: { say: "Pull the hair forward over the face with the balloon. Then let in damp air. Water settles on everything, and the charge leaks away through it.", set: { q: 1, free: 1, bx: 132, by: -262 }, frame: [-250, -392, 580, 590], tall: [-225, -392, 520, 610], at: "l", room: [0.3, 0.05, 0.93, 0.9] },
  handles: [{ keys: ["bx", "by"], ranges: [[-188, 260], [-300, -60]], label: ["Balloon, left and right", "Balloon, up and down"], from: 7, keeps: true, value: (s) => (s.q < 0.5 ? "The charge has leaked away. The hair lies flat" : `The balloon is ${s.bx < -60 ? (s.by > -150 ? "in front of the face, and the hair reaches across it" : "in front of the head, and the hair reaches forward") : s.bx < 90 ? "above the head, and the hair stands up" : "behind the head, and the hair reaches back"}`), at: (s, env) => balloonAt(s, env),
    drag: (p) => { let d = [p[0] - H[0], p[1] - H[1]]; const m = Math.hypot(...d) || 1, k = Math.max(1, (RY + 26 + R) / m); d = [d[0] * k, d[1] * k]; return { bx: clamp(H[0] + d[0], -188, 260), by: clamp(H[1] + d[1], -300, -60) }; } }],
  buttons: [{ name: "damp", label: "Let in damp air", from: 7, lasts: 2, set: { q: 0 } }, { name: "rub", label: "Rub it again", from: 7, lasts: 3.1, set: { q: 1 }, says: "The balloon is rubbed and charged again, and the hair reaches for it" }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look: K, px } = env, B = balloonAt(s, env), e = clamp(s.q * s.free), micro = phase(Math.log(0.05 / px), 0, 1.3), wide = 1 - phase(Math.log(0.22 / px), 0, 0.9), dark = mix(K.copper, K.edge, 0.62), skin = mix(K.copper, K.porcelain, 0.52);
    const deep = phase(Math.log(0.045 / px), 0, 1.1);
    if (deep < 1) {
      // ---- shoulders, then the head
      const wool = mix(K.glass, K.ground, 0.56);
      g.poly(HEAD, { fill: g.linear([-90, -110], [80, 90], [[0, shade(skin, 0.16)], [0.42, skin], [1, mix(skin, K.edge, 0.5)]]), stroke: K.edge, width: 1.5 });
      g.with({ clip: HEAD }, () => g.poly([[-76, 58], [-44, 70], [-20, 60], [20, 20], [60, 20], [60, 160], [-60, 160]], { fill: g.linear([-20, 50], [10, 130], [[0, alpha(K.edge, 0)], [0.25, alpha(K.edge, 0.34)], [1, alpha(K.edge, 0.55)]]) }));
      g.poly(BODY, { fill: g.linear([-90, 130], [180, 260], [[0, shade(wool, 0.24)], [0.5, wool], [1, shade(wool, -0.45)]]), stroke: K.edge, width: 1.5 });
      g.with({ clip: BODY }, () => { for (let i = 0; i < 34; i++) { const x = -96 + i * 8.6; g.line(through([[lerp(x, 8, 0.62), 96], [lerp(x, 8, 0.2), 150], [x, 230], [x - 2, 430], [x - 2, 990]], 6), { stroke: K.edge, width: 1, alpha: 0.34 }); } g.line(through([[64, 172], [46, 220], [40, 290], [44, 420], [48, 990]], 8), { stroke: K.edge, thick: 3, alpha: 0.6 }); });
      const neck = through([[-42, 100], [-22, 116], [8, 121], [38, 114], [58, 97]], 8); g.line(neck, { stroke: K.edge, thick: 25, cap: "round" }).line(neck, { stroke: shade(wool, 0.08), thick: 22, cap: "round" }); for (let i = 2; i < neck.length - 1; i += 2) { const [x, y] = neck[i]; g.line([[x - 1, y - 10], [x + (x - 8) * 0.02, y + 10]], { stroke: K.edge, width: 1, alpha: 0.4 }); }
      g.poly(EAR, { fill: shade(skin, -0.04), stroke: K.edge, width: 1.1 }).line(through([[-1, -28], [5, -37], [12, -32], [10, -22], [3, -17]], 6), { stroke: K.edge, width: 0.9, alpha: 0.55 });
      g.poly(CAP, { fill: g.linear([-40, -140], [70, 10], [[0, mix(dark, K.copper, 0.3)], [1, mix(dark, K.edge, 0.4)]]), stroke: K.edge, width: 1.1 });
    }
    // ---- the hair: darker strands first, some behind the balloon and some in front of it
    const all = deep < 1 ? ROOTS.map((r) => strand(r, B, e)) : [], tone = [-0.34, -0.12, 0.1, 0.3].map((k) => shade(mix(K.copper, K.edge, 0.32), k)), pass = (keep) => {
      const set = [[], [], [], []]; all.forEach((l, j) => { if (keep(ROOTS[j].i)) set[Math.min(3, Math.floor((j / ROOTS.length) * 2 + hash(j, 9) * 2.2))].push(l); });
      if (set.flat().length) set.forEach((ls, k) => { if (ls.length) g.line(ls, { stroke: K.edge, thick: k ? 2.1 : 3.4, alpha: 0.55, cap: "round", join: "round" }).line(ls, { stroke: tone[k], thick: k ? 1.35 : 2.4, cap: "round", join: "round" }); });
    };
    pass((i) => i % 5 >= 2);
    balloon(g, K, B);
    pass((i) => i % 5 < 2);
    // ---- what the hair has lost, and what the balloon has gained: the same number
    if (wide > 0.01 && s.q > 0) {
      MARKED.forEach((j, n) => { const a = wide * phase(s.q * KEEP - n * 0.9, 0, 2.4), l = all[j]; if (l) hole(g, K, l[Math.round(STEPS * (0.5 + 0.35 * hash(n, 8)))], 5 * lerp(0.4, 1, a), { a }); });
      SPOTS.forEach(([x, y], n) => electron(g, K, [B[0] + x, B[1] + y], 6 * lerp(0.4, 1, phase(s.q * KEEP - n * 0.9, 0, 2.4)), { a: wide * phase(s.q * KEEP - n * 0.9, 0, 2.4) }));
    }
    if (micro > 0) { if (deep > 0) g.poly([...range(81, (i) => { const x = Math.sign(i - 40) * 100 * ((i - 40) / 40) ** 2; return [H[0] + x, TOP + HILL(x)]; }), [H[0] + 100, TOP + 160], [H[0] - 100, TOP + 160]], { fill: mix(K.copper, K.edge, 0.86), alpha: deep }); atoms(g, K, s, B, micro); }
  },
  notes: {
    answer: "Rubbing moves electrons from the hair to the rubber. The balloon ends up minus and every strand ends up plus. Plus and minus pull on each other, so the hair reaches for the balloon. The strands also push each other away, so they fan out. Nothing new is made. The electrons only changed sides.",
    meet: [
      ["Doorknobs", "Walking on a dry carpet can move electrons between your shoes and the floor. Your body keeps the difference until your finger comes near metal, and then it jumps."],
      ["Laser printers", "A drum is charged all over, and the printer's light wipes the charge off wherever the page will be black. In most printers the black powder sticks only there, and heat melts it onto the paper."],
      ["An open question", "Electrons are the usual explanation. When rubber rubs on hair, charged atoms and tiny torn-off specks may carry some of the charge too, and [researchers still argue](https://doi.org/10.1038/s41570-019-0115-1) about how much."],
      ["The word itself", "Greeks knew that rubbed amber picks up bits of straw. Their word for amber, elektron, gave us electricity and the electron."],
    ],
    number: ["10¹²", "A trillion. That is about how many electrons a few good rubs can move onto a balloon."],
    wrong: ["Rubbing makes electricity.", "The charge was there before, plus and minus in equal amounts. Rubbing pulls some of it to the other side."],
    about: { name: "Static electricity", wiki: "https://en.wikipedia.org/wiki/Static_electricity" }, see: ["weather/lightning", "electricity/capacitor", "chemistry/ionic-bond", "animals/gecko-foot"],
  },
};
