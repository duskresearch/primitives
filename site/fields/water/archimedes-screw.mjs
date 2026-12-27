import { TAU, along, clamp, cubic, hash, lerp, mod, part, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { depth, drop, earth, jet, jetPath, pipe, pocket, screw, splash, tube, turned, water } from "./parts.mjs";

// The foot of the screw is at 0, 0, half under the pond. It turns once in five seconds, and every third pocket carries a red drop.
const S = { at: [0, 0], long: 640, r: 74, core: 20, pitch: 128, wall: 13 }, RATE = 0.2, EACH = 3, RUN = 128;
// To its left, in the same pond: a clear hose wound around a pole.
const H = { at: [-900, 24], long: 744, r: 72, pitch: 124, bore: 21, wall: 3.5 }, BAND = 4.15 * H.pitch;
/** How high a pocket can fill before its water runs back over the shaft into the turn below: the lowest crest on the way back down the spiral, measured in the cut. */
const spill = (a) => { const k = S.pitch / TAU, u = (k * Math.tan(a)) / S.core, side = -(S.pitch / 4) * Math.sin(a), crest = u < 1 ? k * (Math.asin(u) - Math.PI) * Math.sin(a) + S.core * Math.sqrt(1 - u * u) * Math.cos(a) : side; return clamp(-Math.max(crest, side) / Math.cos(a), S.core + 3, S.r); };
const holds = (a) => { const h = S.r - spill(a), tan = Math.tan(a), end = Math.min(S.pitch, h / tan); return h * end - (tan * end * end) / 2; }, USUAL = holds(rad(30));
const lipOf = (a) => [S.long * Math.cos(a) + S.r * Math.sin(a), -S.long * Math.sin(a) + S.r * Math.cos(a)], BANK = 340, LAND = -20;
const place = (o, a, x, v) => [o.at[0] + x * Math.cos(a) + v * Math.sin(a), o.at[1] - x * Math.sin(a) + v * Math.cos(a)];

export default {
  ask: "How does a turning screw carry water uphill?",
  live: true, still: 2,
  opening: { tilt: 30, turn: 0, front: 1, gap: 0, coil: 1 },
  frame: [-150, -450, 1010, 600], tall: [-70, -500, 610, 760],
  title: { set: {}, frame: [196, -478, 560, 350], tall: [250, -556, 330, 540], at: "tl", room: [0, 0, 1, 1] },
  beats: [
    { say: "A screw turns inside a wooden tube, with its foot in a pond. Water comes out at the top.", at: "tl", set: {}, room: [0, 0.05, 1, 1] },
    { say: "Look inside. The water isn't climbing. In every turn of the screw it lies still in the lowest corner, as level as water in a cup.", at: "br", set: { front: 0 }, frame: [196, -232, 300, 190], tall: [250, -300, 190, 270], room: [0, 0, 1, 1] },
    { say: "A hose wound around a pole works the same way. Every loop has a low place, and the water lies there.", at: "tl", set: {}, frame: [-840, -416, 680, 425], tall: [-780, -470, 440, 560], room: [0, 0, 1, 1] },
    { say: "Follow the white band. The hose only goes around and around. But as each loop turns, its lowest place moves along the pole, and the water slides along with it.", at: "br", set: { turn: 0.35 }, frame: [-630, -306, 330, 205], tall: [-575, -350, 230, 290], room: [0, 0, 1, 1] },
    { say: "One full turn moves the water up by one loop.", at: "tl", size: "l", set: { gap: 1, turn: 1 }, frame: [-720, -400, 480, 300], tall: [-570, -430, 300, 400], room: [0, 0, 1, 1] },
    { say: "Back in the screw, the water keeps sliding down to the lowest spot. Each turn moves that spot higher, until the water spills out at the top.", at: "br", set: { front: 0, turn: 1 }, frame: [-10, -486, 900, 620], tall: [40, -470, 610, 640], room: [0, 0, 1, 1] },
  ],
  play: { say: "Tip the screw by its top end. The steeper it stands, the higher it lifts and the less each turn can hold. Find where it runs dry.", at: "tl", set: { front: 0, turn: 1, tilt: 34, coil: 0 }, frame: [-330, -830, 860, 920], tall: [-80, -850, 790, 1000], room: [0, 0, 1, 1] },
  handles: [{ key: "tilt", min: 22, max: 72, label: "Tilt of the screw, in degrees", from: 7, value: (s) => { const p = Math.round((100 * holds(rad(s.tilt))) / holds(rad(22))); return `Tilted ${Math.round(s.tilt)} degrees, ${holds(rad(s.tilt)) / USUAL > 0.012 ? `each turn holds ${p} percent of a full load` : "the turns hold no water, and the screw runs dry"}`; }, at: (s) => place(S, rad(s.tilt), S.long + 60, 0), drag: (p) => (Math.atan2(-p[1], p[0]) * 180) / Math.PI }],
  draw(g, s, env) {
    const { look, view, t } = env, a = rad(s.tilt), n = s.turn + t * RATE, lip = lipOf(a), share = clamp(holds(a) / USUAL, 0, 1.5), wet = Math.sqrt(share);
    const x0 = Math.min(view[0], -200) - 20, x1 = Math.max(view[2], 400) + 20, bed = [[BANK, LAND], [306, 4], [110, 92], [-60, 142], [-700, 168], [x0, 172]], pond = [[x0, -8], [320, -8], ...bed];
    // ---- pond and bank
    const wetGround = view[3] > -60; if (wetGround) { water(g, look, pond, { level: 0, t, amp: 2.4 }); earth(g, look, [[x1, LAND], ...bed, [x0, Math.max(view[3], 200) + 20], [x1, Math.max(view[3], 200) + 20]], { stones: 80 }); grass(g, look, x1); }
    // ---- the trough that takes the water away. Its legs reach the ground wherever the top of the screw is
    const T0 = [lip[0] + S.wall * Math.sin(a) + 3, lip[1] + 34], floorY = T0[1] + 30, out = jetPath([lip[0], lip[1] - 5 * wet], 118 * Math.cos(a) / 0.866, floorY - 4, 1, 16), runY = floorY - 9 * wet;
    trough(g, look, T0, floorY, x1, wet, t);
    // ---- the hose on its pole
    const reds = range(9, (i) => (Math.floor(-n / EACH) + i) * EACH);
    if (view[0] < -150 && s.coil > 0.01) g.with({ alpha: s.coil }, () => hose(g, look, n, t, s.gap, reds));
    // ---- the screw
    if (view[2] > -160) {
      const o = { ...S, a, turn: n, t, pool: 0, front: s.front, fill: spill(a), wet: share > 0.004 ? 1 : 0 }; screw(g, look, S.at, o);
      if (share > 0.012) { jet(g, look, out, { v: 118, thick: 25 * wet, t, broken: 0.9 }); splash(g, look, [out.at(-1)[0] + 4, runY], { size: 15 * wet, t, n: 12 }); }
      for (const k of reds) { // from the pond into the foot, up with its pocket, out over the lip and away down the trough
        const u = (k + n) * S.pitch, up = pocket(S.at, o, k); if (u < -RUN) continue; let p, f = clamp(share * 6);
        if (u < 0) { const q = pocket(S.at, o, k).world(13, S.r - 12); p = along(cubic([-150, 60], [-110, 96], [-60, 60], q, 14), 1 + u / RUN).p; f = part(u, -RUN, -RUN * 0.7); }
        else if (u < S.long - 13) p = up.rest; else { const d = (u - S.long + 13) * 4.5, e = [up.world(S.long, S.r - 12), ...out.slice(3, -1), [out.at(-1)[0] + 8, runY], [x1 + 400, runY]]; let left = d, i = 1; while (i < e.length - 1 && left > Math.hypot(e[i][0] - e[i - 1][0], e[i][1] - e[i - 1][1])) { left -= Math.hypot(e[i][0] - e[i - 1][0], e[i][1] - e[i - 1][1]); i++; } const L = Math.hypot(e[i][0] - e[i - 1][0], e[i][1] - e[i - 1][1]) || 1; p = [lerp(e[i - 1][0], e[i][0], left / L), lerp(e[i - 1][1], e[i][1], left / L)]; if (p[0] > x1 + 20) continue; }
        drop(g, look, p, Math.max(9.5, 7.5 * g.px), { alpha: f });
      }
    }
    if (wetGround) g.with({ clip: pond }, () => water(g, look, pond, { level: 0, t, amp: 2.4, alpha: 0.3, glints: 0 }));
  },
  notes: {
    answer: "The water never runs uphill. It lies in the lowest corner of each turn of the screw, like water in a cup. When the screw turns, the lowest corner moves a little farther up the tube, and the water slides along to stay in it. Turn by turn, every pocket of water arrives at the top.",
    meet: [["Dry land in the Netherlands", "About a quarter of the country lies lower than the sea. Giant steel screws, some wide enough to stand in, lift water out of the low fields day and night."], ["Run backwards", "Let a river fall through the screw and the water turns it. Two of them were put in the Thames to make electricity for Windsor Castle."], ["Fish", "The pockets are wide and slow, so most fish can ride up a big screw and swim away at the top. The edges of the blade still hurt some of them."], ["Older than its name", "Archimedes made the screw famous more than 2,200 years ago. People in Egypt may have used it before him."]],
    number: ["1 loop", "How far each pocket of water moves up the tube with every turn. Turn the screw twice as fast and twice as much water comes out, until it spins so fast that the pockets no longer fill."],
    wrong: ["The screw pushes the water up the slope.", "The water keeps sliding down to the lowest spot it can reach. The turning screw moves that spot uphill."],
    about: { name: "Archimedes' screw", wiki: "https://en.wikipedia.org/wiki/Archimedes%27_screw" }, see: ["mechanics/screw", "mechanics/inclined-plane", "mathematics/spiral"],
  },
};
/** A clear hose wound around a pole, turning with it. Each loop is drawn in two halves, one behind the pole and one in front. */
function hose(g, look, n, t, gap, reds) {
  const a = rad(30), at = (x, v) => place(H, a, x, v), k = H.pitch / TAU, low = -Math.asin((k * Math.tan(a)) / H.r), xLow = (j) => (j + n + low / TAU) * H.pitch, bottom = (j) => at(xLow(j), H.r * Math.cos(low));
  const half = (j, f0) => { const e = f0 < 0 ? 0.02 : 0.3, lo = Math.max(f0 - e, -n * TAU - j * TAU), hi = Math.min(f0 + Math.PI + e, (H.long / H.pitch - n - j) * TAU); if (hi - lo < 0.12) return; pipe(g, look, range(25, (i) => { const f = lerp(lo, hi, i / 24); return at((j + n + f / TAU) * H.pitch, H.r * Math.cos(f)); }), { bore: H.bore, wall: H.wall, color: mix(look.iron, look.foam, 0.45), full: 0 }); };
  const turn = mod(TAU * (BAND / H.pitch - n), TAU), band = () => { const p = at(BAND, H.r * Math.cos(turn)), d = Math.atan2(-k * Math.sin(a) - H.r * Math.sin(turn) * Math.cos(a), k * Math.cos(a) - H.r * Math.sin(turn) * Math.sin(a)); g.with({ at: p, rot: d }, () => { const w = H.bore / 2 + H.wall + 1.6; g.rect(-8, -w, 16, 2 * w, { r: 2, fill: g.linear([0, -w], [0, w], [[0, look.foam], [0.45, look.porcelain], [1, shade(look.porcelain, -0.3)]]), stroke: look.edge, width: 1.3 }); }); };
  const j0 = Math.floor(-n) - 1, j1 = Math.ceil(H.long / H.pitch - n) + 1;
  for (let j = j0; j <= j1; j++) half(j, 0); if (turn < Math.PI) band();
  tube(g, look, [at(-70, 0), at(H.long + 90, 0)], 34, look.timber); g.line(range(3, (i) => range(60, (q) => at(lerp(-70, H.long + 90, q / 59), -8 + i * 8 + Math.sin(q * 0.7 + i * 2) * 1.2))), { stroke: shade(look.timber, -0.45), width: 0.9, alpha: 0.5 });
  for (let j = j0; j <= j1; j++) half(j, -Math.PI);
  // where a loop turns from the back to the front its two walls melt into one, and the water lies across the low bend
  const bore = (j, f0, f1, stroke) => { const lo = Math.max(f0, (-n - j) * TAU), hi = Math.min(f1, (H.long / H.pitch - n - j) * TAU); if (hi - lo > 0.05) g.line(range(31, (i) => { const f = lerp(lo, hi, i / 30); return at((j + n + f / TAU) * H.pitch, H.r * Math.cos(f)); }), { stroke, thick: H.bore, cap: "butt" }); };
  for (let j = j0; j <= j1; j++) {
    bore(j, Math.PI - 0.75, Math.PI + 0.75, mix(look.ground, look.edge, 0.55)); const y = bottom(j)[1] - 17, x = bottom(j)[0]; bore(j, -0.7, 0.7, mix(look.ground, look.edge, 0.55));
    g.with({ clip: [[x - 90, y], [x + 90, y], [x + 90, y + 60], [x - 90, y + 60]] }, () => bore(j, -1.5, 1.5, g.linear([0, y], [0, y + 32], [[0, look.foam], [0.06, look.foam], [0.07, shade(look.water, 0.34)], [0.2, shade(look.water, 0.26)], [0.21, shade(look.water, 0.06)], [1, mix(look.water, look.deep, 0.34)]])));
  }
  if (turn >= Math.PI || Math.cos(turn) > 0.6) band();
  // each time a low place reaches the end of the hose, its water spills back into the pond
  const end = (H.long / H.pitch - n) * TAU, mouth = at(H.long, H.r * Math.cos(end)); for (let j = j0; j <= j1; j++) { const u = (xLow(j) - H.long) / (H.pitch * 0.42) + 0.25; if (u > 0 && u < 1) { const w = Math.sin(u * Math.PI); jet(g, look, jetPath(mouth, 46, 0, 1, 30), { v: 60, thick: 17 * w, t, broken: 0.6, alpha: Math.min(1, w * 3) }); splash(g, look, [mouth[0] + 46 * Math.sqrt((-2 * mouth[1]) / 981), 0], { size: 16 * w, t, n: 12 }); } }
  for (const j of reds) { const x = xLow(j); if (x > 6 && x < H.long - 20) drop(g, look, bottom(j), 8.2, { alpha: part(x, 6, 40) * (1 - part(x, H.long - 60, H.long - 20)) }); if (gap > 0 && x > 330 && x < H.long) { const p = bottom(j - 1), q = bottom(j), m = 34; g.dim([p[0] + m * Math.sin(a), p[1] + m * Math.cos(a)], [q[0] + m * Math.sin(a), q[1] + m * Math.cos(a)], "", { off: 0, alpha: gap }).label("One turn", [(p[0] + q[0]) / 2 + (m + 26) * Math.sin(a), (p[1] + q[1]) / 2 + (m + 26) * Math.cos(a)], { size: 16, anchor: "middle", alpha: gap }); } }
}
function trough(g, look, [x, y], base, x1, wet, t) {
  const W = look.timber; if (x > x1) return;
  for (let i = 0; x + 60 + i * 250 < x1 + 60; i++) { const q = x + 60 + i * 250; g.line([[[q - 26, LAND + 6], [q + 4, base + 8]], [[q + 34, LAND + 6], [q + 4, base + 8]]], { stroke: look.edge, thick: 15, cap: "butt" }).line([[[q - 26, LAND + 6], [q + 4, base + 8]], [[q + 34, LAND + 6], [q + 4, base + 8]]], { stroke: shade(W, -0.16), thick: 12, cap: "butt" }); const m = lerp(base, LAND, 0.62); g.rect(q - 26, m, 60, 9, { fill: shade(W, 0.05), stroke: look.edge, width: 1.1 }); }
  g.rect(x, y - 8, x1 - x + 40, base - y + 8, { fill: g.linear([0, y - 8], [0, base], [[0, shade(W, -0.42)], [1, shade(W, -0.62)]]), stroke: look.edge, width: 1.1 });
  if (wet > 0.02) { const d = 9 * wet; water(g, look, [x, base - d, x1 + 40, base], { level: base - d, t, amp: 1.2, glints: 0 }); g.line([[x + 20, base - d * 0.45], [x1 + 20, base - d * 0.45]], { stroke: look.foam, thick: 1.8, alpha: 0.6, dash: [34, 46, 15, 28], dashAt: -t * 115 }); }
  g.rect(x - 6, base, x1 - x + 60, 11, { fill: g.linear([0, base], [0, base + 11], [[0, shade(W, 0.3)], [1, shade(W, -0.1)]]), stroke: look.edge, width: 1.2 }).rect(x - 6, y + 6, 9, base - y - 6, { fill: shade(W, 0.2), stroke: look.edge, width: 1.2 }).rect(x + 3, y - 12, x1 - x + 50, 6, { fill: shade(W, 0.12), stroke: look.edge, width: 1.1 });
}
function grass(g, look, x1) {
  const c = mix(look.deep, look.brass, 0.32); g.line([[x1, LAND], [BANK, LAND], [306, 4]], { stroke: c, thick: 7, cap: "round" });
  g.line(range(70, (i) => { const x = 318 + i * 13 + hash(i, 2) * 9, h = 7 + hash(i, 3) * 15, y = x < BANK ? lerp(4, LAND, (x - 306) / 34) : LAND; const d = (hash(i, 5) - 0.4) * 13; return x > x1 ? [[0, 900], [0, 901]] : range(6, (k) => [x + d * (k / 5) ** 2, y + 2 - h * (k / 5)]); }), { stroke: c, width: 1.6, cap: "round" });
}
