// Halftone. One newspaper page, seen from arm's length down to a single dot, and once from very low, so that near and far are in the same picture.
import { SERIF } from "../../engine/draw.mjs";
import { shade } from "../../engine/color.mjs";
import { clamp, hash, lerp, part, polar, rad, range, smooth, TAU, turn } from "../../engine/math.mjs";
import { R, STEP, TILT, covers, eye, ink } from "./_halftone.mjs";
import { text } from "./parts.mjs";

const [W, TOP, FOOT] = [450, -645, 735], BOX = [-410, -335, 410, 335], PILE = 13, EACH = 12, CORD = 352;
const page = ([dx, dy, r]) => [[-W, TOP], [W, TOP], [W, FOOT], [-W, FOOT]].map((p) => { const q = turn(p, r); return [q[0] + dx, q[1] + dy]; });
const PAPERS = range(PILE, (i) => page(i === PILE - 1 ? [0, 0, 0] : [15 * (hash(i, 7) - 0.5), 17 * (hash(i, 8) - 0.5), 0.022 * (hash(i, 9) - 0.5)])); // no two papers in a pile lie quite square
const SUN = 85, EDGE = [-80, 170], WIDE = [-48.79, 277.89], TALL = [-53.03, 277.89]; // EDGE: where night ends, in the south. WIDE and TALL: two neighbors, one about a third covered and one about two thirds
const seen = ([x, y], [qx, qy] = WIDE) => { const p = turn([x - qx, y - qy], Math.PI / 4); return [p[0] + qx, p[1] + qy]; }, PAIR = seen(TALL); // where a dot stands on the page after the turn
const STORY = [
  ["In the sky", "The Moon is at first quarter tonight. Its right half is in sunlight and its left half is in the dark. Look for it in the south at sunset. It goes down around midnight."],
  ["Where to look", "Find the line where day meets night. The Sun is low there, and every crater rim throws a long shadow. Rest your field glasses on the harbor wall."],
  ["On the quay", "The cherry market sold out by eleven this morning. The growers say the dark ones ripened a week early. More come over on the first boat on Wednesday."],
  ["To our readers", "The picture above took one ink. Hold this page close to your nose, then at the end of your arm, and see what becomes of the Moon."],
];
// The frames of the three close screens, for a wide page and for a phone
const ROWS = [[EDGE[0] - 100, EDGE[1] - 60, 200, 125], [EDGE[0] - 30, EDGE[1] - 48, 60, 130]], TWO = [[WIDE[0] - 6, WIDE[1] - 3, 12, 6], [PAIR[0] - 3, PAIR[1] - 6, 6, 12]], ALONG = [[-155, -102, 400, 250], [0, -84, 140, 250]];
const FULL = [0, 0, 1, 1], CARD = [[0, 0.115, 1, 0.68], [0.04, 0.09, 0.96, 0.72]], LOW = { turn: -10, tilt: 76, far: 270, qx: 70, qy: 20 }, MET = turn([WIDE[0] - EDGE[0], WIDE[1] - EDGE[1]], Math.PI / 4).map((v, i) => v + EDGE[i]); // MET: where the two dots stand while the rows are shown
/** What the camera sees with this frame in this room: the middle and the width of the view. */
const sees = ([x, y, w, h], [a, b, c, d], aspect) => { const W = Math.max(w / (c - a), (h * aspect) / (d - b)); return { c: [x + w / 2 - ((a + c) / 2 - 0.5) * W, y + h / 2 - (((b + d) / 2 - 0.5) * W) / aspect], w: W }; };
let last = [];
const sunAt = (a) => (Math.abs(a - last[0]) < 1e-6 ? last[1] : (last = [a, covers(a)])[1]);

export default {
  even: true, // this page keeps the two squares in view by itself while the camera zooms
  ask: "How can a newspaper print gray with only black ink?",
  opening: { sun: SUN, turn: 0, tilt: 0, far: 2600, qx: 0, qy: 0, sky: 0, film: 0, card: 0, tied: 0 },
  frame: [-450, -645, 900, 1380], tall: [-450, -645, 900, 1380],
  title: { set: { sky: 900 }, frame: [-300, -300, 600, 600], tall: [-300, -300, 600, 600], room: [0.27, 0.05, 1.03, 1.26], tallRoom: [0.0, 0.09, 1.14, 0.68], flood: "black" },
  beats: [
    { say: "This newspaper was printed with one ink, and the ink is black. Its Moon still has pale grays, dark grays and every gray between.", set: { turn: -4 }, frame: [-470, -665, 940, 1420], tall: [-505, -690, 1010, 1470], tallRoom: [0.03, 0.09, 0.97, 0.87], at: "r" },
    { say: "Come close and the gray is gone.", size: "l", set: { turn: -4 }, frame: [-205, -125, 400, 250], tall: [-46, -292, 160, 347], room: FULL, tallRoom: FULL, at: "tl", flood: "black" },
    { say: "The dots stand in straight rows, all the same distance apart. Only their size changes, until the biggest run together into solid black.", set: { turn: 45, qx: EDGE[0], qy: EDGE[1], film: 1 }, frame: ROWS[0], tall: ROWS[1], room: FULL, tallRoom: FULL, at: "tl", flood: "black" },
    { say: "The big dot covers two thirds of its square of paper, so from far away that spot looks dark. The small one covers a third and looks light.", set: { turn: 45, qx: WIDE[0], qy: WIDE[1], film: 2, card: 1 }, frame: TWO[0], tall: TWO[1], room: CARD[0], tallRoom: CARD[1], at: "bl" },
    { say: "Now look along the paper. Near you it is all dots, but farther off they are too small to pick out, and your eye blends ink and paper into gray.", set: { ...LOW, film: 3 }, frame: ALONG[0], tall: ALONG[1], room: FULL, tallRoom: FULL, at: "tl" },
    { say: "The press never prints gray. It prints small dots where the picture is pale and big dots where it is dark, and your eye mixes them with the paper.", set: { turn: -24, tilt: 50, far: 3200, qx: 0, qy: 45, film: 3, tied: 1 }, frame: [-650, -425, 1490, 1290], tall: [-630, -680, 1280, 1720], room: [0.355, 0.07, 1, 1], tallRoom: [0, 0.08, 1, 0.86], at: "l" },
  ],
  play: { say: "Drag the edge of the night across the Moon. No dot moves, they only grow and shrink. Try to make the Moon disappear.", set: { turn: 0, tilt: 0, sky: 900, tied: 0 }, frame: [-318, -318, 636, 636], tall: [-318, -318, 636, 636], tallRoom: [0.02, 0.17, 0.98, 0.88], at: "l", flood: "black" },
  thumb: 2, strip: [1, 3, 4, 5],
  handles: [{ key: "sun", min: 14, max: 166, from: 7, label: "Edge of the night on the Moon", value: (s) => `${Math.round(50 + 50 * Math.cos(rad(s.sun)))} percent of the side we see is in sunlight${s.sun > 145 ? ", and faint light from the Earth shows the rest" : ""}`, at: (s) => polar(-R * Math.cos(rad(s.sun)), TILT), drag: (p) => (Math.acos(clamp(-(p[0] * Math.cos(TILT) + p[1] * Math.sin(TILT)) / R, -1, 1)) * 180) / Math.PI }],
  notes: {
    answer: "The press lays down black ink as rows of tiny dots, all the same distance apart. Where the picture is light the dots are small and most of the paper shows. Where it is dark they are large and cover nearly everything. From reading distance the eye blends ink and paper into gray. A picture made of such dots is called a halftone.",
    meet: [
      ["A newspaper photo", "Hold your phone's camera right up to it and zoom in. The face or the sky breaks up into rows of dots."],
      ["A page from a laser printer", "A black and white laser printer holds one black powder. Print a gray square, look at it through a magnifying glass, and you find black marks on white paper."],
      ["The portrait on a banknote", "It uses the same trick with lines. They swell where the face is in shadow and thin out where the light falls."],
    ],
    number: ["100", "Dots from one side of this Moon to the other. Newspapers often print about 85 dots to the inch, so in a real paper this Moon would be 3 centimeters wide."],
    wrong: ["A newspaper mixes gray ink for the gray parts.", "Every mark on the page is the same solid black. The gray appears in your eye, when the dots are too small to see one by one."],
    about: { name: "Halftone", wiki: "https://en.wikipedia.org/wiki/Halftone" },
    see: ["design/cmyk", "optics/eye", "photography/photosite", "astronomy/lunar-phases"],
  },
  draw(g, s, env) {
    const { look } = env, B = look.black, P = look.paper, [x0, y0, x1, y1] = BOX, C = shade(look.cyan, 0.08), [v0, v1, v2, v3] = env.view, wide = v2 - v0, aspect = wide / (v3 - v1), j = env.tall ? 1 : 0;
    let K = { q: [s.qx, s.qy], turn: s.turn + 9 * j * s.tied, tilt: s.tilt - 24 * j * s.tied, far: s.far }, hub = WIDE, near = sees(TWO[j], CARD[j], aspect);
    if (s.card > 0 && s.card < 1) { // into the two squares and out again: they glide across the screen while everything grows around them
      const out = s.film > 2, u = out ? 1 - s.card : s.card, t = out ? 1 - (1 - u) ** 1.7 : u, A = out ? near : sees(ROWS[j], FULL, aspect), Z = out ? sees(ALONG[j], FULL, aspect) : near, w = (v) => A.w ** (1 - v) * Z.w ** v, e = out ? (w(t) - A.w) / (Z.w - A.w) : 0, end = out ? [LOW.qx, LOW.qy] : WIDE;
      const stand = (v) => [0, 1].map((i) => lerp(A.c[i], Z.c[i], u) + w(u) * lerp(((out ? WIDE : MET)[i] - A.c[i]) / A.w, (end[i] - Z.c[i]) / Z.w, v));
      K = { q: WIDE.map((v, i) => lerp(v, end[i], e)), to: stand(t), zoom: w(u) / w(t), turn: lerp(45, out ? LOW.turn : 45, t), tilt: out ? LOW.tilt * t : 0, far: out ? 2600 * (LOW.far / 2600) ** t : s.far }; hub = out ? stand(0) : K.to;
    }
    if (env.h < 480 && !j) K.to = [(K.to ?? K.q)[0], (K.to ?? K.q)[1] + 0.09 * (v3 - v1) * clamp(s.film - 2) * (1 - s.tied)]; // a phone on its side: the far end of the paper stays below the words
    const E = eye(K);

    if (s.sky < 899) {
      // ---- the pile, from the bottom paper up
      for (const [m, a] of [[1.3, 0.08], [0.95, 0.09], [0.6, 0.1], [0.3, 0.12]]) g.poly(E.flat(PAPERS[0].map(([x, y]) => [x + 66 * m, y + 78 * m]), -PILE * EACH), { fill: look.shadow, alpha: a });
      PAPERS.forEach((p, i) => {
        const z = (i - PILE + 1) * EACH, top = i === PILE - 1;
        if (!E.level) for (const [j, k] of [[1, -0.24], [3, -0.04], [2, -0.13]]) { const a = p[j], b = p[(j + 1) % 4]; g.poly(E.flat([[...a, z], [...b, z], [...b, z - EACH], [...a, z - EACH]]), { fill: shade(P, k), stroke: look.edge, width: 0.8 }).line([0.36, 0.68].map((h) => E.flat([[...a, z - EACH * h], [...b, z - EACH * h]]).slice(0, 2)), { stroke: look.edge, width: 0.6, alpha: 0.4, cap: "butt" }); }
        g.poly(E.flat(p, z), { fill: top ? P : shade(P, -0.05), stroke: look.edge, width: top ? 1.2 : 0.8 });
      });
      // ---- the words
      const T = { base: "alphabetic", fill: B }, bar = (y, h) => g.poly(E.flat([[x0, y], [x1, y], [x1, y + h], [x0, y + h]]), { fill: B });
      const line = (words, y, size, o) => { const w = g.measure(words, size, o); if (E.level) return E.on(g, 0, y, () => g.type(words, [0, 0], size, { ...T, ...o })); [...words].forEach((ch, i) => { const cw = g.measure(ch, size, o), x = g.measure(words.slice(0, i + 1), size, o) - cw / 2 - w / 2; if (ch !== " ") E.on(g, x, y, () => g.type(ch, [0, 0], size, { ...T, ...o })); }); };
      line("The Quayside", -505, 152, { weight: 600, track: -2 }); bar(-478, 4); bar(-470, 1.6); bar(-440, 1.6); line("Half the Moon tonight", -366, 86, { weight: 500, track: -0.5 });
      for (const [w, x, anchor, italic] of [["Saturday 12 June", x0, "left"], ["Evening", 0, "center", true], ["Two coins", x1, "right"]]) E.on(g, x, -448, () => g.type(w, [0, 0], 19, { ...T, anchor, italic }));
      STORY.forEach(([head, body], i) => { const x = x0 + i * 210; if (!E.at(x, 706) || !E.at(x + 200, 706)) return; E.on(g, x, 372, () => { g.type(head, [0, 24], 25, { ...T, weight: 700, anchor: "left" }); text(g, look, body, [0, 40], { width: 192, size: 21.5, lead: 27, font: SERIF, weight: 500 }); }); if (i) g.poly(E.flat([[x - 10.5, 376], [x - 9.5, 376], [x - 9.5, 706], [x - 10.5, 706]]), { fill: B, alpha: 0.6 }); });
    }
    // ---- a strap around the pile, pulled tight from the left
    if (s.tied > 0) {
      const n = smooth(part(s.tied, 0.45, 0.95)), low = -PILE * EACH, x = -W - 6, up = clamp(n * 4), over = lerp(x, W + 6, part(n, 0.25, 1)), h = 7, S = look.cyan;
      g.poly(E.flat([[x, CORD - h, low], [x, CORD + h, low], [x, CORD + h, lerp(low, 1, up)], [x, CORD - h, lerp(low, 1, up)]]), { fill: shade(S, 0.12), stroke: look.edge, width: 0.9 });
      if (n > 0.25) g.poly(E.flat([[x, CORD + h], [over, CORD + h], [over, CORD + h + 5], [x, CORD + h + 5]]), { fill: look.shadow, alpha: 0.25 }).poly(E.flat([[x, CORD - h, 1], [over, CORD - h, 1], [over, CORD + h, 1], [x, CORD + h, 1]]), { fill: S, stroke: look.edge, width: 0.9 }).poly(E.flat([[x, CORD - h + 2, 1], [over, CORD - h + 2, 1], [over, CORD - h + 4.4, 1], [x, CORD - h + 4.4, 1]]), { fill: shade(S, 0.45) });
    }
    // ---- the picture: black sky, bare paper where the Moon is, then the dots
    const k = s.sky / 900, b = 900 * (s.tilt > 0 ? smooth(clamp(k / 0.6)) : part(k, 0.35, 1) ** 2); g.poly(E.flat([[x0 - b, y0 - b], [x1 + b, y0 - b], [x1 + b, y1 + b], [x0 - b, y1 + b]]), { fill: B });
    g.poly(E.flat(range(160, (i) => polar(R + STEP * 0.7, (i / 160) * TAU))), { fill: P }); ink(g, B, sunAt(s.sun), E);

    // ---- a clear film ruled in squares. It comes in from the right until every crossing sits on a dot, then slides on by half a square more
    if (s.film > 0 && s.film < 2.5) {
      const f = s.film, into = smooth(part(f, 0.3, 1)), on = smooth(part(f, 1, 1.7)), off = part(f, 2, 2.5), go = 34 * (1 - into) - 12.5 * on - 160 * off, u = polar(STEP, Math.PI / 4), v = [u[1], -u[0]], base = [Math.round((EDGE[0] + EDGE[1]) / (2 * u[0])), Math.round((EDGE[0] - EDGE[1]) / (2 * u[0]))];
      const at = (across, down) => { const a = base[0] + down + 0.5 * on, c = base[1] + across + go; return [u[0] * a + v[0] * c, u[1] * a + v[1] * c]; }, rule = (...p) => E.flat(p);
      const [a0, a1, d0, d1] = env.tall ? [-9.5, 60, -1.5, 40] : [0.5, 70, -12, 40];
      g.line([...range(d1 - d0, (i) => rule(at(a0, Math.ceil(d0) + i), at(a1, Math.ceil(d0) + i))), ...range(a1 - a0, (i) => rule(at(Math.ceil(a0) + i, d0), at(Math.ceil(a0) + i, d1)))].filter((l) => l.length > 1), { stroke: C, width: 1.3, cap: "butt" });
      g.line([rule(at(a0, d1), at(a0, d0)), rule(at(a0, d0), at(a1, d0))].filter((l) => l.length > 1), { stroke: C, width: 3, cap: "square" });
    }
    // ---- two pink cards close in from above and below until one row of squares is left. The two in the middle get a frame
    if (s.card > 0) {
      const [, , w, h] = TWO[j], n = smooth(part(s.card, 0.1, 0.86)), k = lerp(wide / near.w, 1, smooth(part(s.card, 0.9, 1))), c = env.tall ? hub.map((v, i) => v + (PAIR[i] - WIDE[i]) * k) : hub, far = 0.2 * wide, a = [v0 - far, lerp(v1 - far, c[1] - 0.5 * h * k, n), v2 + far, lerp(v3 + far, c[1] + 0.5 * h * k, smooth(part(s.card, 0, 0.62)))], t = 6 * g.px, q = smooth(part(s.card, 0.86, 1)), [bx, by] = [c[0] - 0.5 * w * k, c[1] - 0.5 * h * k];
      g.poly([[[v0 - 9, v1 - 9], [v2 + 9, v1 - 9], [v2 + 9, v3 + 9], [v0 - 9, v3 + 9]], [[a[0], a[1]], [a[0], a[3]], [a[2], a[3]], [a[2], a[1]]]], { fill: look.ground, rule: "evenodd" });
      g.rect(a[0], a[1], a[2] - a[0], t, { fill: look.shadow, alpha: 0.35 }).rect(a[0], a[1], a[2] - a[0], a[3] - a[1], { stroke: look.edge, width: 1.4 });
      if (q > 0) { const m = env.tall ? [[bx, by + 0.5 * h * k], [bx + w * k, by + 0.5 * h * k]] : [[bx + 0.5 * w * k, by], [bx + 0.5 * w * k, by + h * k]]; g.line([[[bx, by], [bx, by + h * k]], [[bx + w * k, by], [bx + w * k, by + h * k]], [[bx, by], [bx + w * k, by]], [[bx, by + h * k], [bx + w * k, by + h * k]], m], { stroke: C, width: 5 * q, cap: "square" }); }
    }
  },
};
