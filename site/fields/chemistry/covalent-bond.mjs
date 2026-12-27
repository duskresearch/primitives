import { clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ball, chain, molecule, openMolecule, sign } from "./parts.mjs";

// Two hydrogen atoms, computed. All lengths are in Bohr radii (0.0529 nanometers), drawn 100 units long.
// The mist is |a + b|² for the two atoms' own electron clouds. It is drawn as steps of gold card: every step up is a place 1.8 times as crowded.
const U = 100, STEP = 0.3, OUT = 2.9, CARDS = 11, HIGH = 25, BEST = 1.4, NM = 0.0529;
const cloud = (R) => { const z = 1 + 0.69 * Math.exp(-0.9 * R), w = z * R, S = Math.exp(-w) * (1 + w + (w * w) / 3), n = z ** 3 / (1 + S); return (a, b) => n * (Math.exp(-z * a) + Math.exp(-z * b)) ** 2; };
/** The near half of the line where the mist has thickness c, round the left atom only: from its far left to the middle of the page. */
function edge(f, R, c) {
  if (f(0, R) <= c) return null; const mid = R / 2, pts = [], joined = f(mid, mid) > c;
  for (let i = 0; i <= 44; i++) {
    const th = Math.PI * (1 - i / 44), cx = Math.cos(th), sy = Math.sin(th), wall = cx > 1e-6 ? mid / cx : 9, at = (r) => f(r, Math.hypot(r * cx - R, r * sy)); let lo = 0, hi = Math.min(wall, 9);
    if (at(hi) > c) break; for (let k = 0; k < 17; k++) { const m = (lo + hi) / 2; if (at(m) > c) lo = m; else hi = m; } pts.push([(-mid + lo * cx) * U, lo * sy * U]);
  }
  if (joined) { let lo = 0, hi = 5; for (let k = 0; k < 17; k++) { const y = (lo + hi) / 2, d = Math.hypot(mid, y); if (f(d, d) > c) lo = y; else hi = y; } pts.push([0, lo * U]); }
  return { pts, joined };
}
const flip = (L) => L.map(([x, y]) => [-x, y]).reverse();
/** How high a nucleus stands: the top of the cards under it. */
const peak = (R) => HIGH * ((OUT + Math.log(cloud(R)(0, R)) / 2) / STEP + 0.55);
// a phone is taller than it is wide, so there we look down more steeply, and swing around until the two atoms stand one above the other
const tilt = (s, tall) => (tall ? lerp(s.pitch + 22 * clamp((72 - s.pitch) / 40), 90, clamp(s.bank / 60)) : s.pitch), bank = (s, tall) => (tall ? -rad(s.bank) : 0);
const sideOf = (s) => ({ sp: Math.sin(rad(s.pitch)), cp: Math.cos(rad(s.pitch)) });
const nucleusAt = (R, s, side) => { const { sp, cp } = sideOf(s); return [(side * R * U) / 2, -peak(R) * cp - 9 * cp + 0 * sp]; };
// back: undoes the swing of the phone view, so the light stays at the upper left
const unroll = (rot) => ([x, y]) => [x * Math.cos(rot) + y * Math.sin(rot), y * Math.cos(rot) - x * Math.sin(rot)];
function relief(g, look, R, s, rot) {
  const f = cloud(R), { sp, cp } = sideOf(s), back = unroll(rot), low = back([9 + 5 * sp, 5 + 12 * sp]), rim = back([1.4 * g.px, 1.6 * g.px]);
  for (let k = 0; k < CARDS; k++) {
    const e = edge(f, R, Math.exp(-2 * (OUT - STEP * k))); if (!e) break;
    const t = k / (CARDS - 1), c = t < 0.55 ? mix(mix(look.electron, look.cream, 0.78), look.electron, t / 0.55) : mix(look.electron, mix(look.electron, look.brass, 0.62), (t - 0.55) / 0.45);
    const fronts = e.joined ? [[...e.pts, ...flip(e.pts).slice(1)]] : [e.pts, flip(e.pts)], lay = (L, z) => L.map(([x, y]) => [x, y * sp - z * cp]), z0 = k * HIGH, z1 = z0 + HIGH;
    for (const front of fronts) {
      const rear = front.map(([x, y]) => [x, -y]).reverse(), whole = [...front, ...rear], x0 = front[0][0], x1 = front.at(-1)[0], m = (x0 + x1) / 2, v = back([(x1 - x0) / 2, 200 * sp]);
      g.poly(lay(whole, z0).map(([x, y]) => [x + low[0], y + low[1]]), { fill: k ? look.edge : look.shadow, alpha: k ? 0.17 : 0.32 });
      if (cp > 0.02) g.poly([...lay(front, z1), ...lay(front, z0).reverse()], { fill: g.linear([x0, 0], [x1, 0], [[0, shade(c, -0.08)], [0.3, shade(c, -0.2)], [1, shade(c, -0.42)]]), stroke: look.edge, width: 1 });
      g.poly(lay(whole, z1), { fill: g.linear([m - v[0], -v[1]], [m + v[0], v[1]], [[0, shade(c, 0.16)], [0.5, c], [1, shade(c, -0.07)]]), stroke: look.edge, width: k ? 0.9 : 1.3 });
      g.line(lay(rear, z1).map(([x, y]) => [x + rim[0], y + rim[1]]), { stroke: shade(c, 0.6), width: 1, alpha: 0.7 });
    }
  }
}
// The force between the two atoms, from the Morse curve fitted to hydrogen: depth 0.1745 hartree, 1.028 per Bohr radius. Above 0 pulls them together.
const force = (R) => { const x = Math.exp(-1.028 * (R - BEST)); return 2 * 0.1745 * 1.028 * (1 - x) * x; }, ARROW = 740;
/** Let go at a distance R0: the two atoms fall together, overshoot, and ring until they rest. t in seconds, slowed about a hundred million million times. */
function ring(R0, t) { let R = R0, v = 0; const n = Math.min(900, Math.floor(t * 240)); for (let i = 0; i < n; i++) { v += (-force(R) * 330 - 2.3 * v) / 240; R += v / 240; } return lerp(R, BEST, phase(t, 2.6, 3.8)); }
const gapNow = (s, env) => (env?.since?.go < 1e6 ? ring(s.R, env.since.go) : s.R);

const M = [1190, 0], K = 1.6, LONG = [1190, 720], LAST = [1190, 1500]; // the scenes, one beside the other. For the last screen the two atoms rise into view at LAST
const home = (s) => (s.move > 0 ? [LAST[0], LAST[1] + 1000 * (1 - phase(s.move, 0, 0.55))] : [230 * Math.sin(Math.PI * clamp(s.methane)), 0]);
export default {
  ask: "There is no glue between atoms, and no hook. So what holds them together?",
  opening: { R: BEST, pitch: 40, arrows: 0, ruler: 0, methane: 0, gap: 620, links: 0, move: 0, bank: 0 },
  frame: [-380, -330, 760, 540], tall: [-330, -400, 660, 640],
  title: { set: { R: 2.4, pitch: 31 }, frame: [-400, -290, 800, 480], tall: [-262, -330, 524, 610], room: [0.27, 0.05, 0.965, 0.75] },
  beats: [
    { say: "In a hydrogen atom, one electron spreads like a mist around the nucleus, the ivory ball. The higher the gold, the thicker the mist. The nucleus is positive, and the mist is negative.", at: "l", set: { R: 12, pitch: 30 }, frame: [-905, -300, 420, 480], tall: [-810, -330, 420, 560], room: undefined },
    { say: "A second hydrogen atom drifts in. With this much space between them, neither one feels the other.", at: "tl", set: { R: 7.7, pitch: 58, bank: 72 }, frame: [-690, -330, 1380, 640], tall: [-400, -650, 800, 1300] },
    { say: "Closer, and the two mists run together. Seen from above, there is one cloud now. Both electrons move around both nuclei.", at: "r", set: { R: 2.6, pitch: 90, bank: 90 }, frame: [-430, -315, 870, 640], tall: [-315, -450, 630, 900] },
    { say: "Minus pulls plus. The gold between them draws both nuclei in.", size: "l", at: "tl", set: { R: 2, pitch: 20, arrows: 1 }, frame: [-228, -318, 456, 262], tall: [-190, -270, 380, 420] },
    { say: "Squeeze them too close, and the two nuclei push each other away.", at: "bl", set: { R: 0.98, pitch: 20, arrows: 1 }, frame: [-430, -310, 860, 420], tall: [-306, -330, 612, 570] },
    { say: "They rest where the pull and the push are equal. A little closer or farther, and something drives them back. This hold is called a covalent bond.", at: "r", set: { R: BEST, pitch: 52, arrows: 1, ruler: 1 }, frame: [-350, -370, 700, 600], tall: [-300, -350, 600, 620] },
    { say: "Draw the electrons as beads, and you can count them. Carbon has four gaps in its outer layer, and each hydrogen has one. Every shared pair fills a gap in both. This is methane, the gas in a stove.", at: "l", set: { arrows: 1, ruler: 1, methane: 1, gap: 0 }, frame: [M[0] - 300, -300, 600, 600], tall: [M[0] - 276, -330, 552, 660] },
    { say: "Carbon can share with carbon too, link after link. Wax and most plastics are chains like this. In every link, two nuclei hold on to the same electrons, and that holds them to each other.", at: "tl", set: { arrows: 1, ruler: 1, methane: 1, gap: 0, links: 1 }, frame: [LONG[0] - 560, LONG[1] - 330, 1120, 660], tall: [LONG[0] - 330, LONG[1] - 480, 660, 960], room: [0, 0.2, 1, 1] },
  ],
  play: { say: "Drag a nucleus and find the distance where both arrows vanish. Then pull it far out and let go.", at: "bl", set: { R: 2.8, pitch: 25, arrows: 1, ruler: 1, move: 1, methane: 1, gap: 0, links: 1 }, frame: [LAST[0] - 540, LAST[1] - 350, 1080, 510], tall: [LAST[0] - 380, LAST[1] - 400, 760, 680], room: undefined },
  handles: [{ key: "R", min: 0.95, max: 5, label: "Distance between the nuclei", value: (s) => (s.R * NM).toFixed(3) + " nanometers, " + (Math.abs(force(s.R)) < 0.007 ? "at rest" : force(s.R) > 0 ? "pulled together" : "pushed apart"), from: 9, at: (s, env) => { const p = nucleusAt(gapNow(s, env), { pitch: tilt(s, env?.tall) }, 1), h = home(s); return [p[0] + h[0], p[1] + h[1]]; }, drag: (p, s) => (2 * (p[0] - home(s)[0])) / U }],
  buttons: [{ name: "go", label: "Let go", from: 9, lasts: 3.8, says: "The two atoms swing in and out and settle where both arrows vanish" }],
  strip: [0, 2, 4, 7],
  draw(g, s, env) {
    const { look } = env, [x0, y0, x1, y1] = env.view, R = gapNow(s, env), H = home(s), rot = bank(s, env.tall); let nuclei = [];
    s = { ...s, pitch: tilt(s, env.tall) };
    if (x0 < H[0] + 1100 && x1 > H[0] - 1100 && y0 < H[1] + 520 && y1 > H[1] - 520) g.with({ at: H, rot }, () => {
      relief(g, look, R, s, rot); const cast = unroll(rot)([6, 14]);
      const P = [-1, 1].map((q) => nucleusAt(R, s, q));
      nuclei = P.map(([x, y]) => [x * Math.cos(rot) - y * Math.sin(rot) + H[0], x * Math.sin(rot) + y * Math.cos(rot) + H[1]]);
      for (const p of P) g.ellipse([p[0] + cast[0], p[1] + cast[1]], 22, 13, { fill: look.edge, alpha: 0.3 });
      const F = force(R) * ARROW * s.arrows;
      if (Math.abs(F) > 5) P.forEach((p, i) => { const q = (i ? -1 : 1) * Math.sign(F), a = [p[0] + q * 27, p[1]]; g.arrow(a, [a[0] + q * Math.abs(F), a[1]], { stroke: look.ink, width: 3.4, head: clamp((Math.abs(F) * 0.4) / g.px, 6, 17) }); });
      if (s.ruler > 0 && !env.thumb) { const { sp, cp } = sideOf(s), y = Math.min(P[0][1] - 50, -300 * sp - HIGH * cp - 26) - 700 * (1 - s.ruler); g.line([[[P[0][0], y - 12], [P[0][0], P[0][1] - 26]], [[P[1][0], y - 12], [P[1][0], P[1][1] - 26]], [[P[0][0], y], [P[1][0], y]]], { stroke: look.ink, width: 1.4 }).label(`${(R * NM).toFixed(3)} nanometers`, [0, y - 12 - 6 * g.px], { size: 16, anchor: "middle" }); }
    });
    for (const p of nuclei) { ball(g, look, { c: "hydrogen", r: 21 }, p); sign(g, look, p, 9, 1, { color: look.ink }); }
    // each scene is still in view when the next one arrives
    const m = [M[0] + 700 * (1 - phase(s.methane, 0, 0.55)) - 170 * Math.sin(Math.PI * clamp(s.methane)), -640 * phase(s.links, 0.4, 1)];
    if (x1 > m[0] - 1300 && y0 < 520) openMolecule(g, look, "methane", { at: m, k: K, gap: s.gap * (1 - 0.42 * Math.sin(Math.PI * clamp(s.methane))), shadow: 1 });
    if (s.links > 0) {
      const far = 1 - phase(s.links, 0, 0.6), at = [LONG[0] + 500 * far, LONG[1] + 500 * far - 950 * phase(s.move, 0.4, 1)], turn = [["x", 24], ["z", -21]];
      molecule(g, look, LINKS, { at, k: 1, turn, mid: true });
    }
  },
  notes: {
    answer: "Two atoms are held together by electrons they share. The electrons gather between the two nuclei. Electrons are negative and nuclei are positive, so both nuclei are pulled toward the same spot in the middle. If they come too close they push each other away, so they settle at a fixed distance. That hold is a covalent bond.",
    meet: [
      ["Diamond", "Every carbon atom shares electrons with four neighbors, all the way through. A diamond is one enormous molecule."],
      ["Air", "Nitrogen atoms go around in twos and share three pairs. That is one of the strongest bonds there is, and why most of the air you breathe in comes straight back out unchanged."],
      ["Superglue", "The liquid is made of small molecules. A trace of water sets them sharing electrons with one another, and they lock into long chains."],
      ["Frying an egg", "Heat unfolds the proteins, and some of them then form new bonds between sulfur atoms. That is partly why an egg never turns runny again."],
    ],
    number: ["0.074 nm", "The distance between the two nuclei in a hydrogen molecule. A sheet of paper is about a million times as thick."],
    wrong: ["A bond is a little stick between two atoms.", "Nothing solid is there. Models use sticks because a bond keeps a steady length, but it can stretch, squeeze and shake like a spring."],
    about: { name: "Covalent bond", wiki: "https://en.wikipedia.org/wiki/Covalent_bond" }, see: ["electricity/static-charge", "chemistry/ionic-bond", "chemistry/electron-shell"],
  },
};
const LINKS = chain(16);
