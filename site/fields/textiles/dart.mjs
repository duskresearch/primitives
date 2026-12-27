import { dist, range } from "../../engine/math.mjs";
import { WEDGE, bodice, crease, sheet } from "./_dart.mjs";

const end = (w, v) => crease(w, v.yaw, v.down);
const FX = (tall) => (tall ? [0, 1100] : [760, 60]);
const slope = (w) => Math.round((Math.acos(1 - w / 360) * 180) / Math.PI);
// On a phone we look from higher up, so the cloth fills the tall page.
const eye = (s, tall) => (tall ? { yaw: s.yaw * 0.9, down: 46 } : { yaw: s.yaw, down: 32 });
const SEWN = { w: WEDGE, sew: 1, extra: 1, lean: 88, yaw: 0 };
export default {
  ask: "How can flat cloth fit a round body?",
  thumb: 0, strip: [2, 3, 4, 6],
  opening: { w: 0, lean: 0, sew: 0, pins: 0, mark: 0, extra: 0, lay: 0, ball: 0, yaw: -34, fit: 0, body: 0 },
  frame: [-240, -250, 480, 360], tall: [-195, -240, 390, 400],
  title: { set: { w: WEDGE, sew: 0.5, pins: 1, extra: 1 }, frame: [-330, -170, 560, 350], tall: [-148, -222, 276, 340], room: [0, 0, 1, 1] },
  beats: [
    { say: "A square of cloth is flat and a ball is round. Lay one on the other and they touch only at the top.", at: "l", set: { ball: 1 }, frame: [-230, -350, 460, 420], tall: [-184, -345, 368, 470] },
    { say: "Smooth it down and the edge ripples. There is more cloth around the edge than there is ball for it to lie on.", at: "l", set: { ball: 1, lay: 1 }, frame: [-205, -300, 400, 350], tall: [-172, -315, 344, 430] },
    { say: "So the extra has to go somewhere. Mark it as a wedge, wide at the edge of the cloth and closing to a point.", at: "r", set: { mark: 1, extra: 1 }, frame: [-212, -150, 444, 300], tall: [-160, -152, 314, 304] },
    { say: "Fold the wedge shut, and the middle has to rise.", size: "l", at: "r", set: { mark: 1, extra: 1, w: WEDGE, pins: 1 }, frame: [-184, -165, 420, 300], tall: [-148, -188, 280, 320] },
    { say: "The edge is shorter and the middle is not, so the cloth can't lie flat. Sewn shut all the way to its point, the fold is a dart.", at: "tl", room: [0, 0.16, 1, 1.02], tallRoom: [0, 0.12, 1, 0.97], set: { w: WEDGE, pins: 1, sew: 0.66, yaw: -48, extra: 1 }, frame: [-150, -112, 236, 150], tall: [-88, -150, 170, 230] },
    { say: "Press the fold to one side. The red threads ran straight across the flat cloth, and now they bend at the seam.", at: "bl", set: { ...SEWN }, frame: [-190, -125, 380, 235], tall: [-144, -160, 288, 290] },
    { say: "Cloth cut to go around the chest hangs straight down from it. At the waist there is too much.", at: "l", set: { ...SEWN, body: 1 }, frame: [520, -460, 480, 620], tall: [-230, 580, 460, 640] },
    { say: "Two darts fold the extra away at the waist, along the blue stitches. They end below the chest, so the cloth keeps its room where the body is fuller.", at: "l", set: { ...SEWN, fit: 1, body: 1 } },
  ],
  play: { say: "Pull the end of the fold out and make the tallest tent you can. The wider the wedge, the higher the middle stands.", at: "bl", set: { w: 36, sew: 0, extra: 1, lean: 0, yaw: -34, fit: 0, body: 0 }, frame: [-215, -185, 430, 300], room: [0, 0.04, 1, 0.86], tall: [-160, -225, 322, 350] },
  handles: [{ key: "w", min: 6, max: 84, label: "Width of the wedge, in degrees", from: 9, value: (s) => `A wedge of ${Math.round(s.w)} degrees, and the cloth slopes ${slope(s.w)} degrees`, at: (s, env) => end(s.w, eye(s, env.tall)), drag: (p, s, env) => { const v = eye(s, env.tall); return range(79, (i) => 6 + i).reduce((a, b) => (dist(end(b, v), p) < dist(end(a, v), p) ? b : a)); } }],
  draw(g, s, env) {
    const { look, tall, view } = env, B = FX(tall), v = eye(s, tall), gone = s.body ** 1.6; // the small cloth is pushed off the page as the dress form comes in from the other side
    if (gone < 1 && (tall ? view[1] < 260 : view[0] < 260)) g.with({ at: tall ? [0, -260 * gone] : [-560 * gone, 0] }, () => sheet(g, look, { ...s, ...v }));
    if (s.body > 0 && (tall ? view[3] > 540 : view[2] > 540)) bodice(g, look, B, s.fit);
  },
  notes: {
    answer: "By folding some of it away. A dart is a fold shaped like a wedge, wide at the edge of the cloth and closing to a point. Sewn shut, it shortens the edge and leaves the middle as it was, so the cloth has to rise around the point. Nothing is cut away and nothing is stretched.",
    number: ["32\u00b0", "The slope of the cloth on this page once its dart is sewn. The wedge measures 56\u00b0, and that angle alone sets the slope. A bigger cloth with the same wedge rises at the same slope."],
    meet: [
      ["Back of a fitted shirt", "Two long darts run down it, pointed at both ends. They take in the small of the back and let go above and below."],
      ["The top of a skirt", "Short darts below the waistband let the cloth go from a narrow waist to wider hips."],
      ["A paper party hat", "It starts as part of a circle. The missing wedge is so wide that the paper stands up as a tall cone."],
      ["Baseball caps", "The crown is sewn from six pieces with pointed tops. Every seam works like a dart, so together they make a dome."],
    ],
    wrong: ["The cloth is stretched into its new shape.", "It is only folded. Pull out the stitches and the same flat square is back, with a crease in it."],
    about: { name: "Dart (sewing)", wiki: "https://en.wikipedia.org/wiki/Dart_(sewing)" }, see: ["textiles/gusset", "cartography/mercator-projection"],
  },
};
