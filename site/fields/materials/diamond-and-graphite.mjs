import { add, clamp, cubic, hash, lerp, phase, range, smooth, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { force, hand } from "./parts.mjs";
import { CORE, DIAMOND, GAP, GRAPHITE, JOIN, LEFT, SHEETS, WIDE, eye, frame, sketch, stone } from "./_diamond-and-graphite.mjs";

const K = 0.012, LAG = 26, GX = -286, DX = 296, WHERE = (env) => (env?.tall ? { G: [0, -215], D: [0, 208] } : { G: [GX, 0], D: [DX, 0] }), // side by side, or one above the other on a phone
  spin = (s) => eye(s.yaw + 38, s.pitch * 0.5), edgeOf = (s) => { const E = spin(s); return DIAMOND.pts.reduce((m, p) => { const q = E(p); return Math.abs(q[1]) < 34 ? Math.max(m, q[0]) : m; }, 0); },
  atom = (x, y, w, h) => [JOIN[0] + x * K, JOIN[1] + y * K, w * K, h * K]; // the atoms sit where the pencil line meets the stone
const topY = (s) => -((SHEETS - 1) / 2) * GAP * Math.cos((s.pitch * Math.PI) / 180);

export default {
  ask: "Can diamond and pencil lead be the same stuff?",
  opening: { pencil: 1, pitch: 24, yaw: 14, slide: 0, paper: 0, push: 0, press: 0, hands: 0, two: 1, mark: 0 },
  frame: [-560, -330, 1120, 700], tall: [-350, -330, 700, 760],
  title: { at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.18, 1, 0.92], frame: [-775, -395, 1180, 740], tall: [-350, -330, 700, 720] },
  beats: [
    { say: "The left half of this diamond is a pencil drawing. The right half is real. The black of the pencil and the clear stone are both carbon.", set: { pencil: 0 }, frame: [-322, -268, 560, 350], tall: [-190, -205, 340, 400], at: "tl", room: [0, 0, 1, 1] },
    { say: "Go into the pencil line. Its atoms lie in flat sheets, like chicken wire, drawn here far too big. Each atom holds on to three others.", set: { pencil: 0, pitch: 62, yaw: 8, two: 0 }, frame: atom(GX - 74, -170, 490, 300), tall: atom(-130, -215 - 170, 260, 300), at: "r", room: [0, 0, 1, 1] },
    { say: "The sheets lie more than twice as far apart as the atoms in them, and hardly hold each other. Press down, and some stay on the paper.", set: { pencil: 0, pitch: 13, yaw: 8, slide: 1, paper: 1, two: 0 }, frame: atom(GX - 320, -250, 720, 470), tall: atom(-240, -215 - 250, 540, 600), at: "tl" },
    { say: "In the diamond, each atom holds on to four others, above, below and to the sides.", set: { pencil: 0, pitch: 16, yaw: 44, mark: 1 }, frame: atom(DX - 328, -172, 440, 275), tall: atom(-88, 208 - 100, 180, 220), at: "tl", room: [0, 0, 1, 1] },
    { say: "The same atoms,\nin another pattern.", size: "l", set: { pencil: 0, pitch: 16, yaw: 20 }, frame: atom(-524, -215, 1040, 430), tall: atom(-250, -410, 500, 830), at: "bc" },
    { say: "Push the graphite, and its top sheets slide, because nothing strong ties one sheet to the next. Push the diamond, and every atom is held on all sides.", set: { pencil: 0, pitch: 16, yaw: 20, hands: 1, push: 100, press: 0.8 }, frame: atom(-610, -225, 1250, 440), tall: atom(-290, -410, 590, 830), at: "bc" },
  ],
  play: { say: "Push both. Slide every sheet of the graphite, then try to move one atom of the diamond.", set: { hands: 1, push: 100, press: 0.3 }, at: "bc" },
  handles: [
    { key: "push", min: 0, max: 150, label: "Push on the graphite", from: 7, value: (s) => { const n = range(SHEETS, (j) => s.push - (SHEETS - 1 - j) * LAG > 1).filter(Boolean).length; return n ? `${n} of its ${SHEETS} sheets ${n > 1 ? "have" : "has"} moved` : "Nothing has moved yet"; }, at: (s, env) => { const { G } = WHERE(env); return atom(G[0] - WIDE + s.push - 40, G[1] + topY(s) - 4, 0, 0).slice(0, 2); }, drag: (p, s, env) => (p[0] - JOIN[0]) / K - WHERE(env).G[0] + WIDE + 40 },
    { key: "press", min: 0, max: 1, label: "Push on the diamond", from: 7, value: (s) => (s.press < 0.05 ? "The finger rests on the diamond" : `Pushed ${(5.6 * s.press).toFixed(1)} times as hard as the graphite, the diamond has not moved`), at: (s, env) => { const { D } = WHERE(env); return atom(D[0] + edgeOf(s) + 100 - 60 * s.press, D[1] + 4, 0, 0).slice(0, 2); }, drag: (p, s, env) => (WHERE(env).D[0] + edgeOf(s) + 100 - (p[0] - JOIN[0]) / K) / 60 },
  ],
  draw(g, s, env) {
    const { look, view, px } = env, w = view[2] - view[0], seen = clamp(Math.log(90 / w) / Math.log(90 / 22));
    g.flood(look.ground);
    if (seen < 1) { // the drawing, the stone and the pencil
      const a = 1 - seen; g.ellipse([150, 330], 210, 16, { fill: look.shadow, alpha: 0.32 * a }); sketch(g, look, a); stone(g, look, a);
      const off = 1 - smooth(s.pencil); env.tall ? pencil(g, look, add(LEFT, [2 + 90 * off, 12 + 560 * off]), a, 1.2) : pencil(g, look, add(LEFT, [-6 - 420 * off, 8 + 330 * off]), a);
    }
    if (seen <= 0) return;
    g.with({ at: JOIN, scale: K, alpha: seen }, () => {
      const { G, D } = WHERE(env), E = eye(s.yaw, s.pitch), inView = [(view[0] - JOIN[0]) / K, (view[2] - JOIN[0]) / K], base = G[1] + E([0, 0, -((SHEETS - 1) / 2) * GAP - 30])[1];
      // ---- paper, a mat of fibers
      if (s.paper > 0.001) { const y = base + 24 + 1000 * (1 - smooth(s.paper)), top = range(62, (i) => [G[0] - 660 + i * 24, y + 7 * spread(i, 3) + 5 * Math.sin(i * 0.8)]); const shape = [...top, [G[0] + 804, y + 700], [G[0] - 660, y + 700]]; g.poly(shape, { fill: shade(look.tin, -0.06), stroke: look.edge, width: 1.6 }); g.with({ clip: shape }, () => { for (const i of range(90)) { const p = [G[0] - 660 + 1400 * hash(i, 4), y + 14 + 260 * hash(i, 5)], d = 0.5 * spread(i, 6), l = 60 + 90 * hash(i, 7); g.line(cubic(p, add(p, [l * 0.3, l * d * 0.6 - 14]), add(p, [l * 0.7, l * d + 14]), add(p, [l, l * d]), 12), { stroke: shade(look.tin, i % 2 ? -0.3 : 0.4), thick: 6 + 6 * hash(i, 8), cap: "round", alpha: 0.75 }); } }); }
      // ---- graphite, sheet by sheet from the bottom
      if (env.tall ? view[1] < JOIN[1] + 20 * K : inView[0] < 40) for (const [j, L] of GRAPHITE.entries()) {
        const moved = s.slide * Math.max(0, j - 1) * 44 + Math.max(0, s.push - (SHEETS - 1 - j) * LAG), drop = s.slide * (j < 2 ? -6 : 10), ends = E([-WIDE - 20, 0, L.pts[0][2]]);
        const pts = L.pts.map((p) => { const q = E(p); return [q[0] + G[0] + moved, G[1] + q[1] - drop, q[2] - L.pts[0][2] * Math.sin((s.pitch * Math.PI) / 180)]; });
        const c = [[-WIDE - 12, -124], [WIDE + 12, -124], [WIDE + 12, 124], [-WIDE - 12, 124]].map(([x, y]) => { const q = E([x, y, L.pts[0][2]]); return [q[0] + G[0] + moved, G[1] + q[1] - drop]; }); g.poly(c, { fill: mix(look.carbon, look.ground, 0.55), alpha: 0.34 }); // a faint film shows each sheet as one thing
        frame(g, look, pts, L.bonds, { near: 130 });
      }
      // ---- diamond
      const away = 900 * (1 - smooth(s.two)); if (away < 890) { const Q = spin(s), e = edgeOf(s), pts = DIAMOND.pts.map((p) => { const q = Q(p); return [q[0] + D[0] + away - 2 * s.press * clamp((q[0] + e) / (2 * e)), D[1] + q[1], q[2]]; }); frame(g, look, pts, DIAMOND.bonds, { near: 190, fade: 0.82, mark: CORE, show: s.mark }); }
      // ---- one finger for each. The arrows are drawn from the push
      if (s.hands > 0.001) { const far = 700 * (1 - smooth(s.hands)), tip = [G[0] - WIDE * Math.cos((s.yaw * Math.PI) / 180) - 26 + s.push - far, G[1] + topY(s) + 2], tip2 = [D[0] + edgeOf(s) + 11 - 2 * s.press + far, D[1] + 4];
        hand(g, look, { at: tip, pose: "pinch", flip: true, sleeve: 700 }); hand(g, look, { at: tip2, pose: "pinch", sleeve: 700 });
        const a = phase(s.hands, 0.7, 1); if (s.push > 1) force(g, look, { at: add(tip, [14, -46]), dir: [1, 0], size: 0.34 * clamp(s.push / 8), kind: "squeeze", wide: 13, alpha: a }); if (s.press > 0.01) force(g, look, { at: add(tip2, [30 + 190 * s.press, -66]), dir: [-1, 0], size: 1.9 * s.press, kind: "squeeze", wide: 10 + 22 * s.press, alpha: a }); }
    });
  },
  notes: {
    answer: "Yes. Diamond and graphite are both carbon and nothing else. In graphite, the gray stuff in a pencil, each atom is tied to three others in a flat sheet, and the sheets slide off onto paper. In diamond each atom is tied to four others in every direction, so nothing can slide. Only the pattern differs.",
    meet: [["Pencils", "There is no lead in them. The core is graphite baked with clay, and more clay makes a harder pencil."], ["Dry locks", "Locksmiths puff powdered graphite into a lock. Its sheets slide, and dust doesn't stick to it the way it sticks to oil."], ["Saw blades", "Nearly all the diamond in tools was never dug up. Factories press it out of graphite, and it cuts stone, glass and concrete."], ["Tape and a pencil", "In 2004, two physicists in Manchester pulled single sheets off graphite with sticky tape. It won them a Nobel Prize."]],
    number: ["4, not 3", "The neighbors each carbon atom is tied to in diamond, and in graphite. That is the whole difference."],
    wrong: ["Diamond has the strongest bonds of all.", "The bonds inside a sheet of graphite are stronger. Diamond is hard because it is held in every direction."],
    about: { name: "Allotropes of carbon", wiki: "https://en.wikipedia.org/wiki/Allotropes_of_carbon" }, see: ["chemistry/covalent-bond", "materials/slip"],
  },
};

/** A yellow pencil, its point at p, coming from the lower left, or from below on a phone. */
function pencil(g, look, p, a, rot = 2.62) {
  const c = mix(look.chain, look.fire, 0.45); g.with({ at: p, rot, alpha: a }, () => {
    g.poly([[6, 10], [120, 50], [900, 50], [900, 20]], { fill: look.shadow, alpha: 0.35 });
    g.poly([[0, 0], [84, -25], [84, 25]], { fill: g.linear([0, -25], [0, 25], [[0, mix(look.wood, look.cream, 0.25)], [1, mix(look.wood, look.cream, 0.6)]]), stroke: look.edge, width: 1.6, join: "round" }).poly([[0, 0], [27, -8], [27, 8]], { fill: look.carbon, stroke: look.edge, width: 1.4, join: "round" });
    for (const [y0, y1, k] of [[-25, -13, -0.36], [-13, 13, 0], [13, 25, 0.32]]) g.poly([[84, y0], ...cubic([84, y0], [70, y0 + (y1 - y0) * 0.3], [70, y0 + (y1 - y0) * 0.7], [84, y1], 10), [900, y1], [900, y0]], { fill: shade(c, k), stroke: look.edge, width: 1.3, join: "round" });
  });
}
