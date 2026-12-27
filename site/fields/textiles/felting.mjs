import { arc, clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { GAP, H, P, around, caught, hair, neighbor, rest, rubbed, step, suds, swatch, sweater, washed, within } from "./_felting.mjs";

// zoom: 0 the sweater, 1 its loops, 2 one hair. Going from one to the next is a jump in size.
// soap: how much of it is in the water. crept: how far the blue hair has moved, root first (to the left). rub: how far the neighbors above are pushed. strokes: rubs done by the wash.
const where = (s) => { const [u, c] = washed(s.strokes); return { u: s.rub + u, c: s.crept + c, h: step(s.lift) }; };
/** The middle of a neighbor. A hair that lies at x (its place when nothing has moved) in the row above or below. */
const above = (x, w) => { const d = caught(w.h); return [x + w.u, -rest(x + w.u + w.c, w.h)]; };

export default {
  ask: "Why does a wool sweater shrink in the wash?",
  opening: { zoom: 2, shut: 0, mat: 1, crept: -2 * P, rub: 0, strokes: 0, lift: 0.5, soap: 0, push: 0, hook: 0, roof: 1, tilt: 0 },
  frame: [-170, -110, 340, 220], tall: [-90, -150, 180, 300],
  title: { at: "tl", set: { zoom: 0 }, frame: [-196, -158, 392, 342], room: [0.33, 0, 1, 1], tall: [-122, -134, 244, 300], tallRoom: [0, 0.25, 1, 1] },
  beats: [
    { say: "A sweater is loops of yarn, and the loops are mostly air. That is what makes it soft and warm.", at: "r", set: { zoom: 1, mat: 0, tilt: -0.42 }, frame: [-40, -104, 224, 206], tall: [-60, -118, 120, 212] },
    { say: "Go closer, to one hair of that yarn. It is covered in scales, like a pine cone, and they all point to the tip.", at: "tl", set: { mat: 0, tilt: -0.42 }, frame: [-104, -62, 208, 130], tall: [-62, -84, 124, 190] },
    { say: "Here the blue hair is squeezed between other hairs, cut across. Push it root first and it slips through, because they ride up each scale and drop off its edge.", at: "bl", set: { crept: 2.6 * P, push: 1 }, frame: [-170, -104, 340, 208], tall: [-84, -130, 168, 260] },
    { say: "Push it tip first and every edge catches. So it creeps one way, and hardly ever back.", at: "bl", set: { crept: 2 * P, push: -1, hook: 1 }, frame: [-110, -70, 220, 140], tall: [-62, -100, 124, 200] },
    { say: "Washing rubs the wool back and forth, and soapy water helps the hairs slide. With every rub, each hair creeps a little deeper.", at: "tl", set: { crept: 2 * P, strokes: 1.5, soap: 1, roof: 0 }, frame: [-170, -128, 340, 214], tall: [-84, -110, 168, 260] },
    { say: "Each hair drags its yarn along. The loops are pulled tight and much of the air is squeezed out.", at: "l", set: { zoom: 1, shut: 1, soap: 1 }, frame: [-182, -150, 372, 300], room: [0.36, 0, 1, 1], tall: [-120, -165, 240, 330] },
    { say: "The sweater kept its wool\nand lost much of its air.", at: "tl", size: "l", set: { zoom: 0, shut: 1, soap: 1 }, frame: [-196, -152, 392, 330], room: [0.4, 0, 1, 1], tall: [-190, -180, 380, 400] },
  ],
  play: { say: "Rub the top hairs back and forth as long as you like. Try to get the blue hair to go back to the right.", at: "bl", set: { zoom: 2, shut: 0, crept: 2 * P, soap: 1 }, frame: [-170, -110, 340, 220], tall: [-90, -130, 180, 260] },
  handles: [{ keys: ["rub", "crept"], ranges: { rub: [-70, 70], crept: [0, 6000] }, key: "rub", min: -70, max: 70, label: ["Rub the hairs above", null], from: 8, value: (s) => { const n = Math.max(0, Math.round((s.crept - 2 * P) / P)); return n ? `The blue hair has crept ${n} ${n > 1 ? "scales" : "scale"} to the left, root first` : "The blue hair has not moved yet"; }, at: (s) => above(caught(step(s.lift)), where(s)), drag: (p, s) => { const to = clamp(p[0] - caught(step(s.lift)), -70, 70); return { rub: to, crept: rubbed(s.rub, to, s.crept) }; } }],
  draw(g, s, env) {
    // Going closer: the next size opens in a round lens and grows until it fills the page.
    const { look, view: [x0, y0, x1, y1] } = env, i = Math.min(1, Math.floor(s.zoom + 1e-4)), f = s.zoom - i, c = [0, 0], r = smooth(f) * (4 + Math.hypot(Math.max(-x0, x1), Math.max(-y0, y1)));
    const q = (r + 6) / lerp(0.5, 1, smooth(f)), box = f > 0.001 && f < 0.999 ? [-q, -q, q, q] : [x0, y0, x1, y1]; // what the lens can show of the next size
    const hole = r / 2.4 ** Math.max(0, f) - 1, scenes = [() => sweater(g, look, s.shut, hole), () => (f > 0.001 && f < 0.999 ? around(g, hole, () => swatch(g, look, s.shut)) : swatch(g, look, s.shut)), () => this.close(g, s, env, box)], at = (k, fn) => (k === 1 ? fn() : g.with({ scale: k }, fn));
    if (f < 0.999) at(2.4 ** Math.max(0, f), scenes[i]);
    if (f < 0.001) return;
    if (f < 0.999) for (const d of [5, 10]) g.circle([c[0] + d * 0.6, c[1] + d], r + 2, { fill: look.shadow, alpha: 0.12 });
    f < 0.999 ? g.circle(c, r, { fill: look.ground }).with({ clip: [arc(c, r, 0, 2 * Math.PI, 64)] }, () => at(lerp(0.5, 1, smooth(f)), i ? scenes[2] : () => within(g, box, () => swatch(g, look, s.shut)))).circle(c, r, { stroke: look.wool, thick: 5 }).circle(c, r + 2.5, { stroke: look.edge, width: 1.6 }).circle(c, r - 2.5, { stroke: look.edge, width: 1.6 }) : scenes[i + 1]();
  },
  close(g, s, { look, view: page, tall }, view) {
    const w = where(s), d0 = caught(w.h), far = (1 - smooth(s.mat)) * 190, n0 = Math.floor(view[0] / GAP) - 2, n1 = Math.ceil(view[2] / GAP) + 2, list = range(n1 - n0, (i) => n0 + i), rot = s.tilt * (tall ? 2.3 : 1);
    if (s.soap * s.mat > 0.01) suds(g, look, smooth(s.soap * s.mat), w.u);
    g.with({ rot }, () => {
      if (s.mat > 0.01) for (const i of list) { // the rest of the wool: two rows above and two below
        const [x, y] = above(d0 + i * GAP, w), lx = d0 + i * GAP + P, ly = rest(lx + w.c, w.h);
        neighbor(g, look, [x + P, y - far - 2 * H * 0.88], i * 4 + 700, 0.5 * s.roof); neighbor(g, look, [lx + P, ly + far + 2 * H * 0.88], i * 4 + 900, 0.5);
        neighbor(g, look, [x, y - far], i * 4 + 501); neighbor(g, look, [lx, ly + far], i * 4 + 603);
      }
      hair(g, look, w.c, w.h, { view, pad: Math.abs(rot) * 120 });
      // every edge that has caught a neighbor
      if (s.hook > 0.01) for (const i of list) for (const [e, m] of [[above(d0 + i * GAP, w)[0] - d0, -1], [i * GAP + P, 1]]) g.circle([e, m * H], g.px * 13, { stroke: look.madder, width: 4, alpha: phase(s.hook, 0.8, 1) });
      const k = Math.abs(s.push), m = -Math.sign(s.push), tail = m < 0 ? 6 : -34; if (k > 0.03) g.arrow([tail, 0], [tail + m * 68 * k, 0], { stroke: look.wool, thick: 7 * Math.min(1, k * 1.8) }); // it grows out of its tail, and shrinks back before it turns around
    });
    const said = (1 - phase(s.mat, 0, 0.4)) * phase(s.zoom, 1.9, 2), end = tall ? 74 : 0.8 * page[2];
    for (const [m, word] of [[-1, "root"], [1, "tip"]]) g.label(word, tall ? [m * end * Math.cos(rot), m * end * Math.sin(rot)] : [m * end, Math.tan(rot) * m * end], { color: look.wool, size: 19, alpha: said });
  },
  notes: {
    answer: "Wool hairs are covered in scales that all point to the tip. Rubbed together, a hair slides root first far more easily than back, so rubbing drives it deeper into its neighbors. Hot soapy water makes that easier. Millions of hairs creep, pull the loops tight and push out much of the air. This is called felting.",
    meet: [
      ["A hair from your head", "Slide it between finger and thumb. From root to tip it feels smooth. From tip to root it drags. Your hair has scales too."],
      ["Piano hammers", "They are covered in thick wool felt, so they can hit steel strings without a clang."],
      ["Yurts", "Herders in Central Asia make tents of felt. They roll wet wool in a mat and let a horse or a camel drag the roll along."],
      ["Washable wool", "It is treated so that its scales are smoothed down or coated. The hairs can't catch, so the sweater keeps its size."],
    ],
    number: ["0.02 mm", "is how thick a fine wool hair is. Most hairs on your head are thicker. You need a microscope to see the scales."],
    wrong: ["The wool itself shrinks.", "Every hair stays about as long as it was. The hairs only move closer together, and the scales keep them there."],
    about: { name: "Felt", wiki: "https://en.wikipedia.org/wiki/Felt" }, see: ["watches/ratchet", "textiles/knit-stitch"],
  },
};
