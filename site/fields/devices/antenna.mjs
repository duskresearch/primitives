import { TAU, clamp, hash, lerp, polar, rad, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { plucks, steps } from "../music/_sound.mjs";
import { electron, hello, loops, loud, plus, ripple, thread } from "./parts.mjs";

// One unit is 2.5 cm, so a wave of 3 meters is 120 units and the best rod 60. The house and the wave are to scale. Tower and hills are not, and the words say so.
// The rod on the tower stands upright at [0, 0]. The rod in the kitchen has its middle at R.
const WAVE = 120, KW = TAU / WAVE, HALF = 60, R = [660, 0], FLOOR = 48, SLOW = 1.7, M = 40; // M: units to the meter
const land = through([[-1500, 330], [-900, 262], [-420, 238], [-130, 212], [0, 206], [110, 226], [290, 268], [420, 214], [520, 104], [590, 52], [720, FLOOR], [850, 52], [960, 92], [1180, 230], [1600, 330], [2200, 360]], 26);
const back = through([[-1500, 170], [-900, 96], [-520, 150], [-240, 66], [60, 142], [300, 60], [520, 150], [820, 40], [1100, 130], [1500, 70], [2200, 200]], 22), mid = through([[-1500, 250], [-820, 186], [-380, 214], [-60, 170], [200, 214], [430, 142], [700, 200], [1010, 120], [1400, 220], [2200, 240]], 22);
/** How far charge swings in a rod of this length (meters) at 100 million swings a second: the push along the rod over what holds the charge back. 1 at the best length. */
function swing(len) {
  const h = Math.PI * len / 3, l = len / 3, ohms = l < 0.25 ? 20 * (Math.PI * l) ** 2 : l < 0.5 ? 24.7 * (Math.PI * l) ** 2.5 : 11.14 * (Math.PI * l) ** 4.17, X = 420 / Math.tan(h);
  return { size: Math.tan(h / 2) / Math.hypot(ohms + 73, X), late: Math.atan2(-X, ohms + 73) };
}
const BEST = Math.max(...range(200, (i) => swing(0.6 + i * 0.0065).size)), heard = (s) => (swing(s.len).size / BEST) * Math.abs(Math.cos((Math.PI / 2) * Math.sin(rad(s.tilt))) / Math.max(1e-6, Math.cos(rad(s.tilt)))) * (Math.abs(s.tilt) > 89.9 ? 0 : 1);
const TUNE = [0, 4, 7, 12, 7, 4, 2, 5, 9, 14, 9, 5, 0, 4, 7, 12, 16, 12, 7, 4, -1, 2, 7, 11];

export default {
  ask: "How does music get into a radio with no wire?",
  live: true, still: 0.62,
  opening: { reach: 740, close: 0, push: 0, len: 1.5, tilt: 0, music: 0, dims: 0, sound: 0, charge: 0.25 },
  frame: [-300, -330, 1130, 680], tall: [-190, -300, 420, 620],
  title: { set: {}, frame: [-250, -262, 1112, 640], tall: [-196, -230, 392, 560], at: "br", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.86] },
  beats: [
    { say: "A metal rod hangs on the tower. Charge crowds into one end of it, then into the other, about 100 million times a second. (Real towers are many times taller, and each electron hardly moves.)", at: "r", set: { reach: 0, close: 1, charge: 1 }, frame: [-62, -46, 104, 92], tall: [-46, -56, 88, 112] },
    { say: "Charge pushes on other charge, even across empty space. Each swing sends a push outward, up and then down, as a wave nobody can see.", at: "br", set: { reach: 420, push: 1, charge: 1 }, frame: [-150, -170, 520, 330], tall: [-70, -190, 290, 400] },
    { say: "No charge crosses the hills. Only the push does.", size: "l", at: "bl", on: "edge", tallRoom: [0, 0, 1, 1], set: { reach: 760 }, frame: [60, -210, 770, 400], tall: [420, -400, 340, 520] },
    { say: "The push arrives in a kitchen and works on the charge in another rod. Up and down it goes there too, in step with the tower.", at: "bl", on: "edge", set: { reach: 760, close: 1, push: 1, charge: 1 }, frame: [594, -56, 150, 104], tall: [622, -96, 94, 150] },
    { say: "In half a swing the push travels 1.5 meters. In a rod of that length it runs from end to end in the same time, so the charge swings the hardest.", at: "bl", on: "edge", set: { reach: 760, dims: 1, charge: 1 }, frame: [560, -66, 190, 116], tall: [584, -140, 124, 196] },
    { say: "The station speeds the swings up a little and slows them down, in step with the music. The radio turns each change back into sound. (Drawn far stronger than it is.)", at: "br", on: "edge", set: { reach: 760, music: 1, sound: 1, charge: 1 }, frame: [400, -190, 460, 250], tall: [560, -290, 226, 350] },
  ],
  play: { say: "Pull the rod longer and shorter to make the music loud. Then lay it down so that it points at the tower.", at: "bl", on: "edge", set: { reach: 760, music: 1, sound: 1, charge: 1, len: 1.05, tilt: 24, dims: 0 }, frame: [584, -62, 190, 112], tall: [612, -122, 116, 180] },
  handles: [{ keys: ["len", "tilt"], ranges: [[0.4, 1.9], [-90, 90]], label: ["Length of the rod, in meters", "Lean of the rod, in degrees from upright"], from: 7, at: (s) => polar((s.len * M) / 2, rad(s.tilt - 90), R), drag: (p) => { const d = [p[0] - R[0], p[1] - R[1]]; return { len: (2 * Math.hypot(...d)) / M, tilt: clamp((Math.atan2(d[0], -d[1]) * 360) / TAU, -90, 90) }; }, value: (s) => `${s.len.toFixed(1)} meters long, ${Math.abs(Math.round(s.tilt))} degrees from upright. The music comes in at ${Math.round(100 * heard(s))} percent of its best` }],
  audioLabel: "Hear the radio",
  audio(ac, out) { const pick = plucks(ac, out), on = steps(ac); let s = {}; return { update(now, env) { s = now; on("tune", (env.t ?? ac.currentTime) * 3.2, 3.2, (when, k) => { const v = s.sound * heard(s); if (v > 0.03) pick(262 * 2 ** (TUNE[k % TUNE.length] / 12), { when, loud: 0.9 * v, long: 1.6 }); }); }, stop() {} }; },
  draw(g, s, env) {
    const { look: K, t, view, tall } = env, [x0, y0, x1, y1] = view, phase = (TAU * t) / SLOW, dark = shade(K.ground, -0.42), wave = mix(K.field, K.voice, s.music);
    // ---- night: sky, stars and two rows of hills
    g.flood(K.ground); g.rect(x0, y0, x1 - x0, y1 - y0, { fill: g.linear([0, -420], [0, 190], [[0, shade(K.ground, -0.34)], [0.6, K.ground], [1, mix(K.ground, K.field, 0.2)]]) });
    for (let i = 0; i < 90; i++) { const p = [-700 + 2000 * hash(i, 1), -520 + 560 * hash(i, 2) ** 1.4]; if (p[0] > x0 && p[0] < x1) g.dot(p, 0.8 + 1.1 * hash(i, 3), K.ink, { alpha: 0.25 + 0.5 * hash(i, 4) }); }
    const hill = (line, a, b) => g.poly([...line, [2200, 900], [-1500, 900]], { fill: g.linear([0, 40], [0, 340], [[0, a], [1, b]]) });
    hill(back, mix(K.ground, K.field, 0.13), K.ground); hill(mid, mix(K.ground, K.graphite, 0.35), shade(K.ground, -0.2));
    this.house(g, K, s);
    // ---- the near hill, with a lit edge
    g.poly([...land, [2200, 900], [-1500, 900]], { fill: g.linear([0, 60], [0, 250], [[0, dark], [1, mix(K.edge, dark, 0.25)]]) }); g.line(land, { stroke: mix(K.ground, K.field, 0.42), width: 1.3 });
    for (let i = 0; i < 26; i++) { const x = -640 + 62 * i + 30 * hash(i, 8), q = land.find((p) => p[0] >= x); if (!q || Math.abs(x) < 46 || (x > 560 && x < 860)) continue; const h = 15 + 15 * hash(i, 9); g.poly([[x - h * 0.24, q[1] + 3], [x, q[1] - h], [x + h * 0.24, q[1] + 3]], { fill: shade(K.ground, -0.5) }); }
    // ---- the wave: loops of push, computed from the swinging rod
    if (s.reach > 1) {
      const over = [...land, [2200, -2000], [-1500, -2000]], bend = (d) => (s.music > 0 ? 15 * s.music * hello(0.11 * t - d / 640) * clamp((d - 90) / 160) : 0);
      const draw = () => { for (const l of loops({ wave: WAVE, phase, from: 9, to: Math.min(s.reach, 770) })) {
        const k = clamp((s.reach - l.r) / 80) * (l.level < 0.3 ? 0.62 : 1) * lerp(0.95, 0.6, clamp(l.r / 760)) * (1 - 0.35 * s.close); if (k < 0.02 || l.r + 70 < x0 * (x0 > 0) - 40 || (x0 > 0 && l.r > x1 * 1.5)) continue;
        for (const side of x0 > 60 ? [1] : [1, -1]) { const pts = l.pts.map(([x, y]) => { const d = Math.hypot(x, y), f = 1 + bend(d) / Math.max(d, 1); return [side * y * f, -x * f]; }); let near = pts; if (g.px < 0.4) { // close up, every loop is a smooth curve all the way round, its two ends included
            const own = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.05), shut = !l.open && Math.hypot(own[0][0] - own.at(-1)[0], own[0][1] - own.at(-1)[1]) < 0.05; if (shut) { own.pop(); near = through(own, 5, true); near.push(near[0]); } else near = through(own, 4); }
          g.line(near, { stroke: wave, thick: Math.max(6.5 * g.px, 4), alpha: 0.13 * k }).line(near, { stroke: wave, thick: Math.max(1.5 * g.px, 1.25), alpha: 0.95 * k }); }
      } }; g.with({ clip: over }, draw);
    }
    // ---- the push itself, as arrows on the way out: they shrink with distance as the real push does, and they show which way an electron is shoved
    if (s.push > 0 && x0 < 60) for (let n = 0; n < 14; n++) { const r = (phase - Math.PI / 2 + Math.PI * (n - 3)) / KW, k = s.push * (1 - s.close) * clamp((r - 70) / 20) * clamp((s.reach - r) / 60); if (k <= 0) continue; const e = -Math.sin(phase - KW * r), L = (4600 / r) * e; g.arrow([r, L / 2], [r, -L / 2], { stroke: K.ink, width: 3.4, head: 13, alpha: k }); }
    this.tower(g, K, s, phase);
    if (x1 > 560) this.radio(g, K, s, t, phase, wave);
  },
  /** A rod cut in the middle, where its wire is joined on. go is how far the charge has swung, -1 to 1: up is plus. */
  rod(g, K, c, len, tilt, go, k = 1, sleeve = 0) {
    const h = len / 2, T = 4.4, a = rad(tilt - 90), n = Math.max(5, Math.round(len / 4.6)), at = (u, v = 0) => { const p = polar(u, a, c); return [p[0] - v * Math.sin(a), p[1] + v * Math.cos(a)]; };
    if (Math.abs(go) > 0.02 && k > 0.05) { g.glow(at(h * 0.86 * Math.sign(go)), 15, K.charge, 0.75 * Math.abs(go) * k); g.glow(at(-h * 0.86 * Math.sign(go)), 13, K.coral, 0.6 * Math.abs(go) * k); }
    for (const [u, v] of [[-h, -1.2], [1.2, h]]) { g.line([at(u), at(v)], { stroke: K.edge, thick: T + 1, cap: "round" }).line([at(u), at(v)], { stroke: K.copper, thick: T, cap: "round" }).line([at(u, -T * 0.27), at(v, -T * 0.27)], { stroke: mix(K.copper, K.ink, 0.5), thick: T * 0.16, cap: "round" }).line([at(u, T * 0.32), at(v, T * 0.32)], { stroke: shade(K.copper, -0.35), thick: T * 0.24, cap: "round" }); }
    if (sleeve) for (const u of [-1, 1]) if (h > 12) g.line([at(u * 8.6), at(u * Math.min(h, 13.4))], { stroke: K.edge, thick: T + 2, cap: "butt" }).line([at(u * 9), at(u * Math.min(h, 13))], { stroke: shade(K.copper, -0.12), thick: T + 1.2, cap: "butt" }).line([at(u * 9, -1.6), at(u * Math.min(h, 13), -1.6)], { stroke: mix(K.copper, K.ink, 0.5), thick: 0.8, cap: "butt" });
    if (k > 0.05) { // electrons: evenly spaced at rest, crowded at one end when they have swung, which leaves the other end short of them
      const A = 0.2 * len * go; for (let i = 0; i < n; i++) { const u = -h + (len * (i + 0.5)) / n; electron(g, K, at(u + A * Math.cos((Math.PI * u) / len)), 1.55, { k, glow: 0.25 }); }
      const bare = clamp(Math.abs(go) * 1.6 - 0.5) * k; if (bare > 0) for (const j of [0, 1]) plus(g, K, at(-Math.sign(go) * (h - 1.6 - j * 4.2)), 1.5, { k: bare * (1 - 0.35 * j) });
    }
    g.with({ at: c, rot: a }, () => g.rect(-3.1, -3.7, 6.2, 7.4, { r: 1.3, fill: K.silicon, stroke: K.edge, width: 1 }).line([[-2, -2.4], [2, -2.4]], { stroke: K.ink, thick: 0.5, alpha: 0.7 }));
  },
  /** The mast, painted in seven bands of red and white as tall masts are, with the rod on an arm at its side. */
  tower(g, K, s, phase) {
    const X = -19, top = -44, foot = 210, w = (y) => lerp(5, 14, (y - top) / (foot - top)), band = (y) => (Math.floor((7 * (y - top)) / (foot - top + 0.01)) % 2 ? K.shell : K.coral), n = 21, Y = (i) => lerp(top, foot, i / n);
    for (let i = 0; i < n; i++) { const a = Y(i), b = Y(i + 1), c = shade(band((a + b) / 2), -0.1); g.line([[[X - w(a), a], [X + w(b), b]], [[X + w(a), a], [X - w(b), b]]], { stroke: shade(c, -0.3), thick: 1.1 }).line([[X - w(b), b], [X + w(b), b]], { stroke: c, thick: 1.3 }).line([[X - w(a), a], [X - w(b), b]], { stroke: mix(c, K.ink, 0.25), thick: 2.6, cap: "butt" }).line([[X + w(a), a], [X + w(b), b]], { stroke: shade(c, -0.22), thick: 2.6, cap: "butt" }); }
    g.line([[X, top], [X, top - 12]], { stroke: K.silicon, thick: 1.4 }).circle([X, top - 13], 2.2, { fill: K.coral }); g.glow([X, top - 13], 16, K.coral, 0.7);
    g.line([[[X + 5, -3], [-3, 0]], [[X + 5, 6], [-3, 1.4]]], { stroke: K.silicon, thick: 1.5 }).line([[X - 5, -44], [X + 5, -44]], { stroke: K.coral, thick: 2 });
    g.line(through([[X - 2, 206], [X - 2, 60], [X - 1, 12], [-9, 4], [-2.4, 0]], 12), { stroke: K.graphite, thick: 1.6 });
    this.rod(g, K, [0, 0], HALF, 0, -Math.sin(phase), s.charge);
  },
  /** A house cut open, so the kitchen shows. */
  house(g, K, s) {
    const L = 588, W = 822, C = -62, wall = mix(K.ground, K.shell, 0.17), out = shade(K.silicon, -0.45);
    g.poly([[L - 22, C - 4], [(L + W) / 2, C - 72], [W + 22, C - 4]], { fill: shade(K.ground, -0.45), stroke: K.edge, width: 1.2 }).line([[L - 22, C - 4], [(L + W) / 2, C - 72]], { stroke: mix(K.ground, K.field, 0.4), width: 1.4 });
    g.rect(L - 7, C - 5, W - L + 14, FLOOR - C + 9, { fill: out, stroke: K.edge, width: 1.2 }).rect(L, C, W - L, FLOOR - C, { fill: g.radial([735, C], 190, [[0, mix(K.ground, K.shell, 0.36)], [1, wall]]) });
    g.rect(L, FLOOR - 3, W - L, 5, { fill: shade(K.copper, -0.4) }).line([[735, C], [735, C + 15]], { stroke: K.edge, thick: 0.8 }).poly([[724, C + 24], [729, C + 15], [741, C + 15], [746, C + 24]], { fill: K.shell, stroke: K.edge, width: 1 }); g.glow([735, C + 27], 34, K.shell, 0.55);
    // a shelf with cups, tiles, and the table
    g.rect(766, -22, 50, 2.6, { fill: shade(K.copper, -0.2), stroke: K.edge, width: 0.8 }); [[772, 9, K.board], [784, 8, K.shell], [796, 11, K.coral]].forEach(([x, h, c]) => g.rect(x, -22 - h, 8, h, { r: 1, fill: c, stroke: K.edge, width: 0.9 }));
    g.shadow([722, FLOOR - 1], 46, 3, 0.5); for (const x of [690, 752]) g.line([[x, 21], [x + (x < 720 ? -3 : 3), FLOOR - 2]], { stroke: K.edge, thick: 3.4 }).line([[x, 21], [x + (x < 720 ? -3 : 3), FLOOR - 2]], { stroke: shade(K.copper, -0.25), thick: 2.6 });
    g.rect(682, 17.4, 78, 3.6, { r: 0.8, fill: K.copper, stroke: K.edge, width: 1 }).line([[683, 18.2], [759, 18.2]], { stroke: mix(K.copper, K.ink, 0.4), thick: 0.5 });
  },
  /** The second rod on its stand, and the radio it feeds. */
  radio(g, K, s, t, phase, wave) {
    const q = phase - KW * R[0], w = swing(s.len), k = heard(s), go = k * Math.cos(q - w.late), push = -Math.sin(q), B = [702, 17.4];
    g.shadow([R[0], FLOOR - 1], 15, 2.4, 0.5); g.line([[[R[0], 30], [R[0] - 11, FLOOR - 2]], [[R[0], 30], [R[0] + 11, FLOOR - 2]], [[R[0], 30], [R[0] + 1.5, FLOOR - 1]]], { stroke: K.graphite, thick: 1.6, cap: "round" }).line([[R[0], 34], R], { stroke: K.edge, thick: 2.6 }).line([[R[0], 34], R], { stroke: K.graphite, thick: 1.8 }).line([[R[0] - 0.5, 34], [R[0] - 0.5, 0]], { stroke: K.silicon, thick: 0.4 });
    g.line(through([[R[0] + 2, 0.6], [R[0] + 14, 7], [R[0] + 21, 13], [B[0] - 11, 12.6]], 14), { stroke: K.edge, thick: 1.5 }).line(through([[R[0] + 2, 0.6], [R[0] + 14, 7], [R[0] + 21, 13], [B[0] - 11, 12.6]], 14), { stroke: K.copper, thick: 0.9 });
    this.rod(g, K, R, s.len * M, s.tilt, go, s.charge, 1);
    if (s.push > 0) { const L = 22 * push, x = R[0] - 13, k = s.push * s.close * clamp(Math.abs(push) * 4 - 0.8); if (k > 0) g.arrow([x, L / 2], [x, -L / 2], { stroke: K.ink, width: 4, head: 14, alpha: k }); }
    // the radio
    const [x, y] = B; g.rect(x - 12, y - 14.5, 24, 14.5, { r: 2.6, fill: g.linear([x, y - 15], [x, y], [[0, mix(K.board, K.ink, 0.18)], [1, shade(K.board, -0.25)]]), stroke: K.edge, width: 1.2 }).rect(x - 10.4, y - 12.8, 11.4, 11, { r: 1.4, fill: K.graphite }).rect(x + 2.6, y - 12.6, 7.8, 4.4, { r: 0.8, fill: mix(K.graphite, K.shell, 0.8), stroke: K.edge, width: 0.7 }).line([[x + 7.2, y - 12.4], [x + 7.2, y - 8.4]], { stroke: K.coral, thick: 0.5 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) g.circle([x - 9.2 + 1.8 * i, y - 11.8 + 1.8 * j], 0.5, { fill: mix(K.shell, K.voice, s.sound * k * loud(0.11 * t)) });
    g.circle([x + 6.5, y - 4.4], 2.6, { fill: K.shell, stroke: K.edge, width: 0.9 }).line([[x + 6.5, y - 4.4], polar(2.1, -0.9, [x + 6.5, y - 4.4])], { stroke: K.edge, thick: 0.5 }); g.line([[x - 9, y], [x - 5, y]], { stroke: K.edge, thick: 1 }).line([[x + 5, y], [x + 9, y]], { stroke: K.edge, thick: 1 });
    if (s.sound > 0 && k > 0.03) { const c = [x + 4, y - 9]; ripple(g, K, c, { dir: -0.75, spread: 0.72, r0: 15, r1: 15 + 46 * s.sound, gap: 1.7, value: (r) => hello(0.35 * t - r / 74) * 1.3, k: s.sound * k }); }
    if (s.dims > 0) { const h = HALF / 2, a = s.dims; g.with({ alpha: a }, () => { g.dim([R[0] + 9, h], [R[0] + 9, -h], "", { off: 0, size: 15 }).dim([R[0] - HALF, -h - 7], [R[0], -h - 7], "", { off: 0, size: 15 }); g.label("1.5 meters", [R[0] + 12, -h + 9], { size: 16, anchor: "start", bold: true }).label("half a wave: 1.5 meters", [R[0] - h, -h - 11], { size: 16, bold: true }); }); }
  },
  notes: {
    answer: "In the tower, charge is driven up and down a metal rod. The push it makes on other charge travels outward as a wave. When that wave passes the rod on your radio, it drives the charge in there up and down the same way, and the radio turns the changes into sound. Such a rod is an antenna.",
    meet: [["Portable radios", "Their rod is about half as long as the best one. The metal inside the radio serves as the other half."], ["Rows of rods on a roof", "Old television antennas have several rods side by side. The extra ones have no wire. They steer the wave toward the one that does."], ["Phones", "Most of their waves are about 6 to 50 centimeters long, so their antennas are short enough to hide in the metal edge of the case."], ["A bad spot", "Move a radio by a step and it may play well again. Waves that bounced off a wall can cancel the straight ones."]],
    number: ["3 m", "The length of one wave at 100 million swings a second, in the middle of the FM dial. Light and radio travel at the same speed, 300,000 kilometers a second."],
    about: { name: "Antenna (radio)", wiki: "https://en.wikipedia.org/wiki/Antenna_(radio)" }, see: ["internet/wi-fi", "devices/contactless-card", "electricity/electromagnet"],
  },
};
