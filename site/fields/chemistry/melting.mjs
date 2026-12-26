// An icicle built from the real rings of ice. The sun shakes its molecules loose from the outside in, they run down, drip and fill a glass. Every one of them is counted and none is lost.
import { TAU, add, clamp, dist, easeIn, hash, lerp, phase, range, smooth, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ICE, beaker, glass, iceSheet, liquid, molecule, shiver, thermometer } from "./parts.mjs";

// ---- The icicle, 430 long. Real ones have ripples about 1 cm apart, whatever their size, so at 23 cm long there is one every 18.7.
const L = 430, FILM = 16, A = 14.5, KM = (A / ICE) * 0.84, R = 100 * KM;
const bare = (y) => 78 * Math.max(0, 1 - y / L) ** 0.62 + 24 * Math.exp(-Math.max(0, y) / 26);
const wide = (y) => bare(y) + 1.5 * Math.sin((y / 18.7) * TAU) * clamp((L - y) / 80) * clamp(y / 40);
/** Where the icicle ends once `off` has melted from every side. */
const tipOf = (off) => { if (bare(0) <= off) return 0; let a = 0, b = L; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; bare(c) > off ? (a = c) : (b = c); } return a; };
const outline = (off, cx = 0, s = 1) => { const T = tipOf(off), n = 420, side = (k) => range(n + 1, (i) => { const y = T * (1 - (1 - i / n) ** 1.5); return [cx + k * s * Math.max(0, wide(y) - off), y * s]; }); return [[cx - s * Math.max(0, bare(0) - off), -20], ...side(-1), ...side(1).reverse(), [cx + s * Math.max(0, bare(0) - off), -20]]; };

// ---- Its molecules, in their places in the ice, and the same ones once they are loose
const sheet = iceSheet(16, 30), scaled = sheet.map((m) => ({ ...m, p: [(m.at[0] * A) / ICE, (m.at[1] * A) / ICE + 285] }));
const keep = scaled.filter(({ p: [x, y] }) => y > 5 && Math.abs(x) < bare(y) - 5), slot = new Map(keep.map((m, j) => [m.i, j])), N = keep.length;
const deepness = keep.map(({ p: [x, y] }, j) => bare(y) - Math.abs(x) + 7 * (hash(j, 21) - 0.5)); // how much must melt before this one is reached
const holds = sheet.links.filter(([a, b]) => slot.has(a) && slot.has(b)).map(([a, b]) => { const p = scaled[a].p, q = scaled[b].p, gives = Math.abs(p[0] - q[0]) < 1 || hash(sheet[a].r, 5) > 0.5; return gives ? [slot.get(a), slot.get(b)] : [slot.get(b), slot.get(a)]; });
/** Push apart any two that overlap. free: 0-1, how easily each one moves. */
function part(P, free, gap, rounds) {
  for (let n = 0; n < rounds; n++) for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const s = free[i] + free[j]; if (s < 0.01) continue; const dx = P[j][0] - P[i][0]; if (dx > gap || dx < -gap) continue; const dy = P[j][1] - P[i][1]; if (dy > gap || dy < -gap) continue;
    const d = Math.hypot(dx, dy) || 1e-6; if (d >= gap) continue; const k = ((gap - d) / d) * 0.5 * Math.min(1, s), a = free[i] / s, b = free[j] / s;
    P[i] = [P[i][0] - dx * k * 2 * a, P[i][1] - dy * k * 2 * a]; P[j] = [P[j][0] + dx * k * 2 * b, P[j][1] + dy * k * 2 * b];
  }
  return P;
}
const loose = part(keep.map(({ p }, j) => add(p, [(hash(j, 22) - 0.5) * 17, (hash(j, 23) - 0.5) * 17])), keep.map(() => 1), A * 0.86, 24);

// ---- The glass that catches them. Places fill from the bottom, first come first served.
const FLOOR = 800, CUP = beaker({ at: [0, FLOOR], w: 95, h: 240, round: 24, flare: 7, thick: 6 });
const seats = part(range(15 * 20, (i) => { const r = Math.floor(i / 13), c = i % 13; return [(c - 6 + (r % 2) * 0.5 - 0.25) * 13.6 + (hash(i, 31) - 0.5) * 13, FLOOR - 13 - r * 14 + (hash(i, 32) - 0.5) * 15]; }).filter(([x, y]) => Math.hypot(Math.max(0, Math.abs(x) - 71), Math.max(0, y - FLOOR + 26)) < 15).sort((a, b) => b[1] - a[1]).slice(0, N), range(N, () => 0.5), 13.2, 14);
const line = [...keep.keys()].sort((a, b) => deepness[a] - deepness[b]), seat = []; line.forEach((j, n) => { seat[j] = seats[n]; });
const FULL = FLOOR - Math.min(...seats.map((p) => p[1])) + 9, LAST = Math.max(...deepness) + FILM + 32;
// In water a hold lasts an instant. Each molecule in the glass keeps reaching for the same neighbor, catches it, and slips off again.
const MATE = seats.map((p, i) => { let best = -1, far = 17; seats.forEach((q, j) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (j !== i && d < far && !(j < i && hash(i + j, 41) < 0.5)) { far = d; best = j; } }); return best; }), WHO = []; seat.forEach((p, j) => { WHO[seats.indexOf(p)] = j; });
const grip = (n, t) => phase(wobble(t * 0.55 + n * 1.7, 71), -0.12, 0.1);

/** The warm brass tip, and how far a point is from it. */
const AIM = [0.94, -0.342], THICK = 8, far = (p, tip) => { const v = [p[0] - tip[0], p[1] - tip[1]], u = Math.max(0, v[0] * AIM[0] + v[1] * AIM[1]), n = [v[0] - AIM[0] * u, v[1] - AIM[1] * u]; return { d: Math.hypot(...n), n }; };
const SIDES = [[-560, 150, 0.42], [-455, 215, 0.52], [-352, 128, 0.44], [-252, 172, 0.46], [-158, 84, 0.34], [168, 98, 0.36], [262, 74, 0.32], [360, 112, 0.4], [462, 90, 0.36], [590, 120, 0.4], [-680, 200, 0.5], [-800, 140, 0.42], [700, 100, 0.4], [820, 120, 0.4]];

export default {
  ask: "What lets go when ice melts?",
  live: true, still: 3.05, thumb: 0,
  opening: { melt: 0, shake: 0.35, th: 0, T: -10, rod: 0, rx: 14, ry: 178 },
  frame: [-130, -70, 260, 690], tall: [-125, -60, 250, 640],
  title: { set: { melt: 19, shake: 0.8 }, frame: [-150, -64, 300, 530], tall: [-132, -60, 264, 520], room: [0.46, 0, 1, 1] },
  beats: [
    { say: "Ice is water holding still. Every molecule is held by the ones next to it, and together they make rings of six.", hint: "The molecules are drawn 28 million times too large.", at: "l", set: {}, frame: [-84, 96, 168, 128], tall: [-70, 80, 140, 170] },
    { say: "Each row of dots is a hold, where a hydrogen of one molecule pulls on the oxygen of the next. A held molecule can shake, but it cannot leave.", at: "r", set: { shake: 0.8 }, frame: [10, 142, 52, 46], tall: [2, 130, 58, 66] },
    { say: "The sun warms the ice to zero degrees. Now the shaking is so hard that holds snap. The outside goes first, because a molecule there has fewer neighbors to hold it.", at: "l", set: { melt: 17, shake: 1.05 }, frame: [-78, 130, 92, 82], tall: [-76, 110, 88, 112] },
    { say: "Loose molecules still touch, but they slide around each other. They run down the ice and gather at the tip as liquid water.", at: "r", set: { melt: 30, shake: 1.05 }, frame: [-62, 306, 124, 138], tall: [-54, 296, 108, 156] },
    { say: "The ice stays at zero.", size: "l", at: "r", set: { melt: 37, shake: 1.05, th: 1, T: 0 }, frame: [-318, -40, 440, 430], tall: [-128, -40, 226, 430] },
    { say: "The sun goes on heating. All of that heat is spent on breaking holds, so none is left to make the ice warmer.", at: "l", set: { melt: 43, shake: 1.05, th: 1, T: 0 }, frame: [-80, 98, 124, 104], tall: [-76, 77, 104, 136] },
    { say: "When the last of the ice has gone, the water can warm up. Getting it from 0 to 80 degrees takes as much heat as melting it did.", at: "l", set: { melt: LAST, shake: 1.5, th: 2, T: 80 }, frame: [-130, 428, 260, 396], tall: [-116, 428, 232, 400] },
    { say: "Every molecule is still one oxygen with two hydrogens. Only the holds let go. In water they catch and slip again, all the time, so nothing keeps a molecule in its place.", at: "r", set: { melt: LAST, shake: 1.5, th: 2, T: 80 }, frame: [18, 672, 84, 76], tall: [6, 650, 78, 100] },
  ],
  play: { say: "Cut the icicle in two with the warm brass tip. Then pull it out, and the holds close the ice behind it.", at: "l", set: { melt: LAST, rod: 1, shake: 0.6, th: 0, T: -10 }, frame: [-86, 96, 190, 142], tall: [-74, 84, 180, 190] },
  handles: [{ keys: ["rx", "ry"], ranges: [[-58, 78], [112, 222]], label: ["Brass tip, left and right", "Brass tip, up and down"], from: 9, value: (s) => (s.rx < -50 ? "the icicle is cut in two" : s.rx > 74 ? "the tip is out, and the ice is whole" : "the tip is in the ice"), at: (s) => [s.rx + AIM[0] * 15, s.ry + AIM[1] * 15], drag: (p) => ({ rx: p[0] - AIM[0] * 15, ry: p[1] - AIM[1] * 15 }) }],
  draw(g, s, env) {
    const { look, t } = env, [x0, y0, x1, y1] = env.view, D = s.melt * (1 - phase(s.rod, 0.36, 0.5)), off = Math.max(0, D - FILM), tip = tipOf(off), teal = look.water, left = clamp((78 - off) / 14), wet = clamp(D / 14) * left;
    // ---- behind it: a low winter sun and the other icicles
    g.circle([-296, 232], 84, { fill: mix(look.cream, look.flame, 0.16) });
    for (const [x, len, w] of SIDES) { const k = 1 - 0.55 * clamp(D / LAST), h = len * k; if (x + 60 < x0 || x - 60 > x1) continue; const O = outline(0, 0, 1).map(([a, b]) => [x + a * w * (h / len), b < 0 ? -20 : (b * h) / L]); g.poly(O, { fill: g.linear([x - 26, 0], [x + 26, 0], [[0, look.cream], [0.45, look.glass], [1, mix(look.glass, teal, 0.45)]]), stroke: look.edge, width: 1.2 }).line(range(12, (i) => { const y = h * (0.1 + 0.055 * i); return [x - bare((y * L) / h) * w * 0.5 * k, y]; }), { stroke: look.cream, thick: 2.6, alpha: 0.9 }); }

    // ---- the ice, and the skin of water around it
    const tipAt = [s.rx + AIM[0] * (1 - s.rod) * 420, s.ry + AIM[1] * (1 - s.rod) * 420], O = outline(off), C = outline(D);
    if (tip > 4) {
      if (D > 0.3) g.poly(O, { fill: g.linear([-70, 0], [70, 0], [[0, mix(look.ground, teal, 0.5)], [1, mix(look.ground, teal, 0.78)]]) });
      if (tipOf(D) > 2) g.poly(C, { fill: g.linear([-72, 0], [72, 0], [[0, look.cream], [0.5, mix(look.cream, look.glass, 0.7)], [1, mix(look.glass, teal, 0.24)]]) });
      if (D > 0.3 && tipOf(D) > 2) g.with({ alpha: clamp(D / 6) }, () => g.line(C.slice(1, -1), { stroke: look.cream, width: 1.4 }));
      { const w = lerp(1, 0.4, clamp(off / 60)); g.line(range(120, (i) => { const y = tip * (0.035 + 0.0021 * i); return [-Math.max(0, wide(y) - off - 5 * w), y]; }), { stroke: look.cream, thick: 2 * w, cap: "round", alpha: 0.85 }).line(range(56, (i) => { const y = tip * (0.36 + 0.002 * i); return [-Math.max(0, wide(y) - off - 5 * w), y]; }), { stroke: look.cream, thick: 1.7 * w, cap: "round", alpha: 0.85 }); }
      if (s.rod > 0.01) g.with({ clip: O }, () => g.line([tipAt, add(tipAt, AIM, 400)], { stroke: mix(look.ground, teal, 0.6), thick: (THICK + 12.5) * 2, cap: "round" }));
    }

    // ---- where every molecule is
    const free = [], P = [], fallen = []; let caught = 0;
    keep.forEach((m, j) => {
      const e = D - deepness[j], warm = s.rod > 0.01 ? 1 - phase(far(m.p, tipAt).d, THICK + 7, THICK + 19) : 0, u = Math.max(phase(e, 0, 9), warm), v = clamp((e - FILM + 3) / 32);
      let p = add([lerp(m.p[0], loose[j][0], u), lerp(m.p[1], loose[j][1], u)], [u * 3.4 * wobble(t * 0.5 + j, 25), u * 3.4 * wobble(t * 0.5 + j, 26)]);
      if (v > 0) { // down the skin, off the tip, into the glass
        const side = m.p[0] < 0 ? -1 : 1, a = smooth(clamp(v / 0.62)), b = easeIn(clamp((v - 0.62) / 0.2)), c = smooth(clamp((v - 0.82) / 0.18)), y = lerp(p[1], tip - 4, a), hug = side * Math.max(0, bare(y) - off - 7), top = FLOOR - (FULL * j) / N;
        p = [lerp(p[0], hug, clamp(v / 0.16)), y]; if (b > 0) p = [lerp(p[0], (hash(j, 27) - 0.5) * 10, clamp(b * 3)), lerp(y, Math.min(top, seat[j][1]) - 6, b)]; if (c > 0) p = [lerp(p[0], seat[j][0], c), lerp(p[1], seat[j][1], c)]; caught += clamp((v - 0.8) / 0.1);
        if (v >= 1) p = add(p, [2 * wobble(t * 0.5 + j, 25), 2 * wobble(t * 0.5 + j, 26)]);
      }
      if (warm > 0) { const { d, n } = far(p, tipAt), l = d || 1; if (d < THICK + 6) p = add(p, [n[0] / l, n[1] / l], (THICK + 6 - d) * s.rod); }
      fallen[j] = v; free[j] = v > 0.55 ? 0 : u; P[j] = p; m.u = u;
    });
    const within = 1 - phase(s.rod, 0, 0.4), hold = () => keep.forEach((m, j) => { if (m.u > 0 && fallen[j] < 0.62) { const [x, y] = P[j], room = Math.max(1.5, bare(y) - off - 5); P[j] = [lerp(x, clamp(x, -room, room), m.u * within), y]; } });
    for (let n = 0; n < 3; n++) { part(P, free, A * 0.84, 1); hold(); }
    keep.forEach((m, j) => { P[j] = add(P[j], shiver(j, t, s.shake * (1 - 0.4 * m.u)));  if (s.th > 1 && fallen[j] >= 1) { for (const [cx, cy, cr] of [[-44, 646, 25], [-64, 627, 15]]) { const v = [P[j][0] - cx, P[j][1] - cy], d = Math.hypot(...v) || 1, q = cr * (s.th - 1); if (d < q) P[j] = add(P[j], v, q / d - 1); } } });

    // ---- the glass, waiting below in the snow
    const cup = y1 > FLOOR - 290, level = FLOOR - 6 - (FULL * caught) / N;
    if (cup) { g.shadow([20, FLOOR + 5], 150, 16, 0.45); g.poly([[x0 - 9, FLOOR + 9], ...range(41, (i) => { const x = lerp(x0 - 9, x1 + 9, i / 40); return [x, FLOOR + 6 - 7 * Math.sin(x / 130) ** 2 * clamp((Math.abs(x) - 100) / 90)]; }), [x1 + 9, FLOOR + 400], [x0 - 9, FLOOR + 400]], { fill: look.cream, stroke: look.edge, width: 1.2 }); glass(g, look, CUP, { part: "back" }); if (caught > 0.5) liquid(g, look, CUP, { level, strength: 0.6, t, calm: 0.6 }); }

    // ---- holds as dots, then the molecules
    for (const [a, b] of holds) { const k = (1 - keep[a].u) * (1 - keep[b].u); if (k < 0.03) continue; const p = P[a], q = P[b]; if (Math.max(p[0], q[0]) < x0 || Math.min(p[0], q[0]) > x1 || Math.max(p[1], q[1]) < y0 || Math.min(p[1], q[1]) > y1) continue; for (const f of [0.575, 0.64, 0.705]) g.circle([lerp(p[0], q[0], f), lerp(p[1], q[1], f)], 0.42 * Math.sqrt(k), { fill: look.ink }); }
    const turnOf = (n) => { const q = seats[MATE[n]], p = seats[n], aim = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI; return aim - 52.25 * (hash(n, 42) > 0.5 ? 1 : -1) + (1 - grip(n, t)) * 80 * wobble(t * 0.5 + n, 72); }, place = new Map(seats.map((_, n) => [WHO[n], n]));
    const put = (j, p) => { const m = keep[j], a = 150 * (hash(j, 28) - 0.5) + 40 * wobble(t * 0.4 + j, 29), n = 200 * (hash(j, 30) - 0.5) + 40 * wobble(t * 0.35 + j, 33); const seatNo = place.get(j); molecule(g, look, "water", { at: p, k: KM, turn: fallen[j] >= 1 && MATE[seatNo] >= 0 ? turnOf(seatNo) : [...m.turn, ["x", a * m.u], ["z", n * m.u]], quiet: 0.42 }); };
    keep.forEach((m, j) => { if (fallen[j] < 1) put(j, P[j]); });
    if (tip > 4) { g.line(O.slice(1, -1), { stroke: look.edge, width: 1.5 }); }

    // ---- a drop: seven come down from behind the eave, gather, and fall. Slower than life, so that it can be seen.
    if (wet > 0) {
      const PERIOD = 4.4, now = ((t % PERIOD) + PERIOD) % PERIOD, y = tip + 3, drop = 2600, fell = Math.max(0, now - 3.7), low = y + 0.5 * drop * fell * fell; let n = 0;
      const seven = range(7, (i) => { const u = phase(now, 0.1 * i, 1.5 + 0.12 * i) * wet, a = (i / 6) * TAU + 0.4, home = i ? [8.6 * Math.cos(a), 8.6 * Math.sin(a) + 4] : [0, 4]; n += phase(u, 0.9, 1); const Y = lerp(-26, y, u), s1 = i % 2 ? 1 : -1, near = phase(u, 0.88, 1); return [lerp(s1 * Math.max(0, bare(Y) - off - 6), home[0], near), Y + home[1] * near + low - y]; });
      const r = 3 + 5.6 * Math.sqrt(n), c = [0, low + 4 * clamp(n / 3)], neck = r * lerp(1.5, 2.3, clamp(fell * 6)); if (low < Math.min(level, FLOOR) - 8) { g.poly([[c[0], c[1] - neck], ...range(25, (i) => { const a = -0.62 + (i / 24) * (Math.PI + 1.24); return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; })], { fill: g.radial([c[0] - r * 0.3, c[1] - r * 0.4], r * 2, [[0, mix(look.glass, teal, 0.42)], [1, shade(teal, 0.02)]]), stroke: look.edge, width: 1.4, alpha: clamp(n) }); seven.forEach((p, i) => molecule(g, look, "water", { at: p, k: KM, turn: 60 * i + 50 * wobble(t * 0.5, 40 + i), quiet: 0.2 })); if (n > 1) g.ellipse([c[0] - r * 0.5, c[1] - r * 0.42], r * 0.15, r * 0.32, { fill: look.cream, alpha: 0.9 }, 0.6); }
    }

    // ---- the thermometer on its string, first against the ice, then in the glass
    if (s.th > 0) { const a = phase(s.th, 0, 1), b = phase(s.th, 1, 2), at = [lerp(-46, -44, b), lerp(lerp(-70, 200, a), 646, b)], top = at[1] - 184; g.line([[at[0], -60], [at[0], top]], { stroke: look.edge, thick: 1.6 }); thermometer(g, look, { at, h: 144, w: 11, T: s.T, lo: -20, hi: 100, step: 20 }); const e = at[0] - 14.3 - g.measure("20", 11.55), y = at[1] - 22 + 0.9; g.line([[e - 6.4, y], [e - 0.9, y]], { stroke: look.ink, thick: 0.8 }); }
    // (the holds of water, under its molecules)
    if (x1 - x0 < 260 && y1 > 560) MATE.forEach((b, n) => { if (b < 0 || !(fallen[WHO[n]] >= 1 && fallen[WHO[b]] >= 1)) return; const p = P[WHO[n]], q = P[WHO[b]], k = grip(n, t) * clamp((260 - x1 + x0) / 60); const d = dist(p, q); if (k > 0.03 && d > 12.8 && d < 18) for (let i = 0, room = d - 12.3, n = clamp(Math.floor(room / 1.05) + 1, 1, 3); i < n; i++) { const f = (8 + room * ((i + 0.5) / n)) / d; g.circle([lerp(p[0], q[0], f), lerp(p[1], q[1], f)], 0.42 * Math.sqrt(k), { fill: look.ink }); } });
    keep.forEach((m, j) => { if (fallen[j] >= 1) put(j, P[j]); });
    if (cup) glass(g, look, CUP, { part: "front" });

    // ---- the brass tip
    if (s.rod > 0.01) { const n = [-AIM[1], AIM[0]], q = (u, v) => add(add(tipAt, AIM, u), n, v), ring = range(17, (i) => { const a = Math.PI / 2 + (i / 16) * Math.PI; return q(THICK + THICK * Math.cos(a), THICK * Math.sin(a)); }); g.poly([...ring, q(430, -THICK), q(430, THICK)], { fill: g.linear(q(0, -THICK), q(0, THICK), [[0, shade(look.brass, 0.1)], [0.22, shade(look.brass, 0.62)], [0.42, look.brass], [0.8, shade(look.brass, -0.36)], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1.5 }).line(range(3, (i) => [q(34 + i * 3, -THICK), q(34 + i * 3, THICK)]), { stroke: look.edge, width: 1, alpha: 0.7 }); }

    // ---- the eave, with snow on it
    if (y0 < 4) { const c = look.wood; g.rect(x0 - 4, -400, x1 - x0 + 8, 372, { fill: look.cream }).rect(x0 - 4, -28, x1 - x0 + 8, 28, { fill: g.linear([0, -28], [0, 0], [[0, shade(c, 0.12)], [0.6, c], [1, shade(c, -0.34)]]) }).line([[[x0 - 4, -28], [x1 + 4, -28]], [[x0 - 4, 0], [x1 + 4, 0]]], { stroke: look.edge, width: 1.4 }); const i0 = Math.floor(x0 / 70) - 2; g.line(range(Math.min(60, Math.ceil((x1 - x0) / 70) + 4), (j) => { const i = i0 + j, x = i * 70 + hash(i, 61) * 50, y = -23 + 18 * hash(i, 62); return [[x, y], [x + 40 + 90 * hash(i, 63), y + 0.4]]; }), { stroke: shade(c, -0.36), width: 0.9, alpha: 0.6 }); }
  },
  notes: {
    answer: "The holds between the molecules. In ice, each water molecule is held in place by its neighbors, in rings of six. Heat makes them shake. At zero degrees the shaking breaks enough holds for molecules to slip past each other, and the ice turns liquid. The molecules themselves do not change.",
    meet: [
      ["A glass of ice water", "It stays close to zero degrees until the ice is gone. The heat of the room goes into breaking holds first."],
      ["Ice cubes", "The rings in ice have empty middles. When they break, molecules move into the gaps, so ice takes about 9 percent more room than the water it came from, and floats."],
      ["Icicles", "Look for ripples on the side. They are about 1 centimeter apart on nearly every icicle in the world, long or short."],
      ["Chocolate", "The crystals of cocoa butter in good chocolate melt at about 34 degrees, a little below the warmth of your mouth."],
    ],
    number: ["80°", "How hot the water would get if the heat that melts ice at zero degrees went into it instead, gram for gram."],
    about: { name: "Melting", wiki: "https://en.wikipedia.org/wiki/Melting" }, see: ["chemistry/hydrogen-bond", "chemistry/boiling", "geology/glacier"],
  },
};
