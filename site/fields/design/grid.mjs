// Four pages of one magazine, ruled with the same six columns. Lying flat the page is seen straight from above; then the camera tips and the pages hang one under another.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { dot, sheet, text } from "./parts.mjs";
import { COL, COLS, GUT, H, M, PAGES, ROW, TOP, W, art, around, cell, head, mid, rule, tint, words } from "./_grid.mjs";

const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
const RED = COLS[4][0], hung = { yaw: -26, pitch: 43, deal: 1, lines: 1, tidy: 1, red: 1 };
const box = (s) => { const c0 = Math.min(s.c0, 5), r0 = Math.min(s.r0, 7), c1 = Math.max(s.c1, c0 + 1), r1 = Math.max(s.r1, r0 + 1); return { c0, c1, r0, r1, at: cell(c0, c1 - c0, r0, r1 - r0) }; };

const size = (s) => { const { c0, c1, r0, r1 } = box(s), n = (v, one) => `${Math.round(v)} ${one}${Math.round(v) === 1 ? "" : "s"}`; return `The bird picture covers ${n(c1 - c0, "column")} and ${n(r1 - r0, "row")}`; };
// where a page lies once all four are dealt out: in a row, or two and two on a phone
const slot = (k, tall) => (tall ? [(k % 2) * 660, (k >> 1) * 860] : [k * 660, 0]);

export default {
  ask: "Every page of a magazine is different. Why do they all look as if they belong together?",
  opening: { yaw: 0, pitch: 90, gap: 290, deal: 0, tidy: 0, rise: 0, lines: 0, red: 0, xray: 0, fan: 0, gaps: 0, own: 0, c0: 0, c1: 4, r0: 1, r1: 5 },
  frame: [-300, -446, 600, 860], tall: [-310, -410, 620, 820],
  title: { set: hung, frame: [-405, -345, 900, 900], tall: [-420, -340, 860, 1220], room: [0.36, 0.09, 1, 1] },
  beats: [
    { say: "Someone drops pictures and words on a page by eye.", at: "l", set: {}, frame: [-300, -446, 600, 860], tall: [-310, -410, 620, 820] },
    { say: "Follow both sides of every piece up to the edge of the paper. Six pieces have twelve sides, and they come out in twelve places.", at: "l", set: { rise: 1 }, frame: [-318, -452, 636, 470], tall: [-310, -450, 620, 700], room: [0.34, 0.08, 1, 1] },
    { say: "Now rule the page into six equal columns, with a narrow gap between them.", at: "r", set: { rise: 1, lines: 1 }, frame: [-318, -452, 636, 470], tall: [-310, -450, 620, 700], room: [0, 0.08, 0.66, 1] },
    { say: "Every piece slides and stretches until both its sides touch a line. The twelve sides now share six places.", at: "r", set: { rise: 1, lines: 1, tidy: 1 }, frame: [-318, -452, 636, 470], tall: [-310, -450, 620, 700], room: [0, 0.08, 0.66, 1] },
    { say: "A narrow gap stays open between neighbors, so a picture never touches the words beside it. The gap is the same width all over the page.", at: "bl", set: { lines: 1, tidy: 1, gaps: 1 }, frame: [-72, 178, 336, 232], tall: [6, 220, 168, 196], room: [0, 0, 1, 0.8] },
    { say: "Other pages have other pictures and other words, cut to other sizes. The lines go straight down through all of them.", at: "l", set: { ...hung, yaw: 27, gap: 235 }, frame: [-460, -370, 900, 1230], tall: [-450, -370, 900, 1250], room: [0.3, 0.06, 1, 1] },
    { say: "Four pages, 44 sides, and all 44 land in the same six places.", size: "l", at: "r", set: { ...hung, yaw: 0, pitch: 90, red: 0, xray: 1 }, frame: [-318, -470, 636, 890], tall: [-310, -440, 620, 850] },
    { say: "After a page or two your eye knows those six places. A new page can hold anything and still belong, because its pieces start and stop where you expect.", at: "bl", set: { ...hung, yaw: 0, pitch: 90, red: 0, fan: 1 }, frame: [-300, -400, 2580, 800], tall: [-310, -410, 1280, 1680], room: [0.03, 0.11, 0.97, 0.63] },
  ],
  play: { say: "Pull a corner of the bird picture and try to stop between two lines. It jumps to the nearest one, and the words make room.", at: "l", set: { yaw: 0, pitch: 90, gap: 290, deal: 0, rise: 0, red: 0, xray: 0, gaps: 0, lines: 1, tidy: 1, own: 1, c0: 0, c1: 4, r0: 1, r1: 5 }, frame: [-300, -446, 600, 860], tall: [-310, -410, 620, 820] },
  handles: [
    { keys: ["c1", "r1"], ranges: [[1, 6], [2, 8]], step: 1, glide: true, label: ["Column where the picture ends", "Row where the picture ends"], value: size, from: 9, at: (s) => { const [x, y, w, h] = box(s).at; return [x + w - W / 2, y + h - H / 2]; }, drag: (p, s) => ({ c1: clamp(Math.round((p[0] + W / 2 - M + GUT / 2) / (COL + GUT)), Math.round(s.c0) + 1, 6), r1: clamp(Math.round((p[1] + H / 2 - TOP + GUT / 2) / (ROW + GUT)), Math.round(s.r0) + 1, 8) }) },
    { keys: ["c0", "r0"], ranges: [[0, 5], [1, 7]], step: 1, glide: true, label: ["Column where the picture starts", "Row where the picture starts"], value: size, from: 9, at: (s) => { const [x, y] = box(s).at; return [x - W / 2, y - H / 2]; }, drag: (p, s) => ({ c0: clamp(Math.round((p[0] + W / 2 - M + GUT / 2) / (COL + GUT)), 0, Math.round(s.c1) - 1), r0: clamp(Math.round((p[1] + H / 2 - TOP + GUT / 2) / (ROW + GUT)), 1, Math.round(s.r1) - 1) }) },
  ],
  thumb: 0, strip: [2, 4, 7, 8],
  draw(g, s, env) {
    const { look } = env, w = view(s, g), tilt = clamp((90 - s.pitch) / 30), come = (k) => (k ? smooth(part(s.deal, (k - 1) * 0.2, (k - 1) * 0.2 + 0.5)) : 1), z = (k) => -s.gap * k, hang = smooth(part(s.deal, 0.62, 1)) * 3 * s.gap;
    const cut = H * smooth(part(s.xray, 0, 0.62)), below = [[-60, cut], [W + 90, cut], [W + 90, H + 90], [-60, H + 90]]; // a page turns see-through from the top edge down to here
    const at = (x, y, h) => w.p([x - W / 2, H / 2 - y, h]);
    for (let k = 3; k >= 0; k--) {
      const u = come(k); if (u < 0.001) continue;
      const f = smooth(part(s.fan, (3 - k) * 0.06, 0.8 + (3 - k) * 0.06)), [sx, sy] = slot(k, env.tall), side = (1 - u) * 1900 + sx * f;
      w.decal([side - W / 2, H / 2 - sy * f, z(k)], [1, 0, 0], [0, -1, 0], () => {
        const lift = k === 3 ? 0.5 : lerp(0.35, 0.06, tilt), part1 = k < 3 && cut > 0, ink = () => sheet(g, look, 0, 0, W, H, { lift, alpha: k < 3 ? clamp((H - cut) / 120) : 1 });
        if (part1) { if (cut < H) g.with({ clip: below }, ink); g.line([[0, cut], [0, 0], [W, 0], [W, cut]], { stroke: look.edge, width: 0.8, alpha: 0.6 }); } else ink();
        if (cut > 0) g.with({ clip: [[0, 0], [W, 0], [W, cut], [0, cut]] }, () => { for (const p of PAGES[k]) { const [fill, a] = tint(look, p); g.rect(...p.box, { fill, alpha: a, blend: "multiply" }); } });
        if (cut < H) g.with({ clip: [[0, cut], [W, cut], [W, H], [0, H]] }, () => {
          page(g, look, s, k);
          // the page above keeps some light off this one
          if (k && tilt * come(k - 1) > 0.01) { const q = 90 + (1 - come(k - 1)) * 1900 - side; g.rect(q, 120, W, H, { fill: look.shadow, alpha: 0.13 * tilt }); g.rect(q + 14, 134, W, H, { fill: look.shadow, alpha: 0.09 * tilt }); }
        });
        rule(g, look, { grow: k ? clamp((u - 0.5) * 2) : s.lines, a: lerp(1, 0.75, tilt), fill: 0.07 * (1 - s.xray), gaps: k ? 0 : s.gaps });
        if (s.red > 0.01) g.line([[RED, 0], [RED, H * (k ? smooth(clamp((u - 0.7) / 0.3)) : s.red)]], { stroke: look.red, width: 2.2 });
      }, { layer: 1 });
      w.done();
      // the column lines run on down the front of the stack, from the page above to this one
      if (k && tilt > 0.02) { const top = z(k - 1), foot = Math.max(z(k), -hang); if (foot < top) {
        for (const [l, r] of COLS) g.poly([at(l, H, top), at(r, H, top), at(r, H, foot), at(l, H, foot)], { fill: look.cyan, alpha: 0.09 * tilt });
        g.line(COLS.flat().map((x) => [at(x, H, top), at(x, H, foot)]), { stroke: look.cyan, width: 1.2, alpha: 0.9 * tilt });
        g.line([at(RED, H, top), at(RED, H, foot)], { stroke: look.red, width: 2.2, alpha: tilt }); } }
      if (tilt > 0.02 && hang >= -z(k) - 1 && s.red > 0.5) dot(g, look, at(RED, H, z(k)), 9 * tilt * smooth(clamp((hang + z(k)) / 60 + (k ? 0 : 1))), { wet: 1 });
    }
    // all the sides of all four pages come out in six places
    if (s.xray > 0.01) [...new Set(PAGES.flat().flatMap((p) => [p.box[0], p.box[0] + p.box[2]]).map((x) => Math.round(x * 10) / 10))].sort((a, b) => a - b).forEach((x, i) => {
      const u = smooth(part(s.xray, 0.45 + i * 0.05, 0.75 + i * 0.05)); if (u < 0.002) return;
      g.line([at(x, H, 0), at(x, lerp(H, -26, u), 0)], { stroke: look.red, width: 2 }); dot(g, look, at(x, lerp(H, -26, u), 0), 9 * clamp(u * 8), { wet: 1 });
    });
    // where each side comes out at the top of the page
    if (s.rise > 0.01) PAGES[0].flatMap((p) => { const b = boxOf(p, s.tidy); return [[b[0], b[1]], [b[0] + b[2], b[1]]]; }).forEach(([x, y], i) => {
      const u = smooth(part(s.rise, i * 0.045, i * 0.045 + 0.48)), top = lerp(y, -24, u); if (u < 0.002) return;
      g.line([at(x, y, 0), at(x, top, 0)], { stroke: look.red, width: 1.5 }); dot(g, look, at(x, top, 0), 6.5 * clamp(u * 6), { wet: 1 });
    });
  },
  notes: {
    answer: "Most pages of a magazine are ruled with the same columns before anything is placed on them. Each picture and each block of words starts on one line and ends on another. Sizes change from page to page, but the edges keep landing in the same places, so your eye always knows where to look.",
    meet: [
      ["National park maps", "The folded guides handed out at parks in the United States have shared one grid since 1977. Massimo Vignelli designed it, and new guides still fit their maps and pictures into it."],
      ["Websites", "Many are built on twelve columns, because twelve splits evenly into halves, thirds, quarters and sixths. On a phone the pieces stack up in one."],
      ["Newspapers", "A page of news is cut into narrow columns, and a bigger story gets a headline across more of them."],
      ["Swiss posters", "Designers in Zurich and Basel built posters on strict columns in the 1950s. Josef Müller-Brockmann, one of them, wrote the book on grids that students still buy."],
    ],
    number: ["21", "Places a picture can sit across six columns: six that are one column wide, five that are two wide, and so on down to one that takes all six."],
    wrong: ["A grid makes every page look the same.", "It fixes where things may start and stop. How many columns each one takes is still free, so no two pages need to match."],
    about: { name: "Grid (graphic design)", wiki: "https://en.wikipedia.org/wiki/Grid_(graphic_design)" }, see: ["typography/baseline-grid", "design/alignment", "bookbinding/imposition", "photography/rule-of-thirds"],
  },
};
const boxOf = (p, tidy) => p.loose ? p.box.map((v, i) => lerp(p.loose[i], v, smooth(tidy))) : p.box;
/** Everything printed on page k. The first page starts out dropped by eye, and in the reader's hands its picture can stand anywhere on the grid. */
function page(g, look, s, k) {
  const ink = 1, own = !k && s.own > 0.0001;
  if (!own) { for (const p of PAGES[k]) { const b = boxOf(p, k ? 1 : s.tidy); if (p.kind === "art") art(g, look, p.what, b, ink); else if (p.kind === "head") head(g, look, p.what, b, ink); else words(g, look, [b], p.what, ink); } return; }
  const { c0, c1, r0, r1, at } = box(s), R = Math.round, out = Math.min(clamp(c1 - 4), clamp(r1 - 5)), free = around(R(c0), R(c1), R(r0), R(r1), out < 0.5), a = Math.min(mid(c0), mid(c1), mid(r0), mid(r1));
  head(g, look, PAGES[0][0].what, PAGES[0][0].box, ink);
  words(g, look, free.boxes, 0, a * ink);
  const [x, y, cw, ch] = cell(4, 2, 5, 3); if (out < 0.99) art(g, look, "cherries", [x + 240 * out, y, cw, ch], ink);
  const cap = free.lone.find((b) => b[3] > 150); if (cap) text(g, look, "A blackbird in the top of the tree, a day before the pickers.", [cap[0], cap[1]], { width: COL, size: 11.7, lead: 15.33, weight: 660, alpha: a * ink });
  art(g, look, "bird", at, ink);
}
