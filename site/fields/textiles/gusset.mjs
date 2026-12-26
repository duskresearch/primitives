import { dist, range } from "../../engine/math.mjs";
import { bared, elbow, figure } from "./_gusset.mjs";

const UP = 122, WAVE = [-195, -262, 590, 556], TALL = [-118, -250, 370, 560], TOP = 142; // TOP: as far as the arm goes on the last screen, with the whole hand in view
const posed = (s, env) => (env?.tall ? { ...s, yaw: s.yaw + s.turn } : s); // on a phone the figure turns further, so that the whole arm fits
export default {
  ask: "What is the diamond of cloth under a shirt's arm for?",
  thumb: 6, strip: [2, 3, 5, 6],
  opening: { lift: 14, open: 0, gus: 0, yaw: 12, down: 9, turn: 40, hem: 0, arc: 0 },
  frame: WAVE, tall: TALL,
  title: { set: { lift: 130, open: 1, gus: 99, yaw: 72, down: -24, turn: 0 }, at: "l", frame: [-250, -140, 360, 225], tall: [-72, -140, 160, 190], room: [0, 0, 1, 1] },
  beats: [
    { say: "This shirt has no diamond. While the arm hangs down, the cloth hangs straight.", at: "l" },
    { say: "Raise the arm and the seam under it goes up too, dragging the side of the shirt along. The waist shows, and the cuff slides down the wrist.", at: "l", set: { lift: UP, hem: 1 } },
    { say: "All of that pull lands on one point, and shirts tear there.", at: "r", size: "l", set: { lift: UP, yaw: 45, down: 2, turn: 0, hem: 1 }, frame: [20, -60, 170, 170], tall: [35, -70, 140, 200] },
    { say: "Four seams meet there. Cut the stitches and the arm is free: the shirt drops back into place, and a gap opens under the arm.", at: "l", set: { lift: UP, open: 0.1, yaw: 48, down: 4, turn: 4, hem: 1 }, frame: [-160, -262, 460, 556], tall: TALL },
    { say: "Seen from the side, the gap is a diamond. Two of its edges belong to the shirt and two to the sleeve.", at: "l", set: { lift: UP, open: 0.1, yaw: 85, down: -18, turn: 0 }, frame: [-110, -100, 220, 220], tall: [-75, -125, 165, 260] },
    { say: "So fill it with a square of cloth, set on its corner and sewn in along all four edges. This is a gusset.", at: "l", set: { lift: UP, open: 0.1, yaw: 85, down: -18, turn: 0, gus: 1 } },
    { say: "Lower the arm, and the square folds in half under it.", at: "r", set: { lift: 40, open: 0.1, yaw: 25, down: -6, turn: 0, gus: 1 }, frame: [20, -50, 200, 195], tall: [35, -65, 130, 190] },
    { say: "The arm turns around the red pin, at the shoulder. The seam under it sits well below the pin, so it swings out in a wide arc, and the gusset is the spare cloth for that swing.", at: "r", set: { lift: UP, open: 0.1, yaw: 0, down: 0, turn: 0, gus: 1, arc: 1 }, frame: [15, -110, 210, 220], tall: [30, -125, 180, 262] },
  ],
  play: { say: "Raise the arm as far as it goes. Then take the gusset out and try to do it again without showing the waist.", at: "l", set: { lift: 92, open: 0.1, gus: 1, yaw: 34, turn: 28, arc: 0, hem: 1 }, frame: [-195, -322, 590, 612], tall: [-118, -340, 370, 640] },
  handles: [{ key: "lift", min: 14, max: TOP, label: "Angle of the arm, in degrees", from: 9, value: (s) => { const up = bared(s.lift, s.open); return `The arm is ${Math.round(s.lift)} degrees from straight down. ${up >= 1 ? `The side of the shirt has gone up ${up} cm` : "The lower edge of the shirt is where it was"}`; }, at: (s, env) => elbow(posed(s, env)), drag: (p, s, env) => { const v = posed(s, env); return range(TOP - 13, (i) => 14 + i).reduce((a, b) => (dist(elbow({ ...v, lift: b }), p) < dist(elbow({ ...v, lift: a }), p) ? b : a)); } }],
  buttons: [{ name: "out", label: "Take the gusset out", from: 9, lasts: 2.6, set: { open: 0, gus: 0 }, says: (s) => `The shirt and the sleeve are sewn to each other. With the arm at ${Math.round(s.lift)} degrees, the side of the shirt has gone up ${bared(s.lift, 0)} cm` }, { name: "back", label: "Sew it back in", from: 9, lasts: 3.6, set: { open: 0.1, gus: 1 }, says: "The blue square is back under the arm, and the lower edge of the shirt has dropped to where it was" }],
  draw(g, s, env) { figure(g, env.look, posed(s, env), env.view); },
  notes: {
    answer: "It gives the arm room to go up. An arm turns at the shoulder, but the seam under it sits about 13 cm lower, so when the arm rises that end of the sleeve swings away from the shirt. The gusset, a small square of cloth, fills the gap and folds away when the arm comes down.",
    number: ["21 cm", "How far apart the two seams are on this page when the arm goes up. That is about 8 inches. The gusset is a square with sides of 15 cm, and from corner to corner it measures the same 21 cm."],
    meet: [
      ["Old linen shirts", "They were sewn from straight rectangles, so hardly any cloth was wasted. Small squares under the arms gave back the reach."],
      ["Climbing pants", "A diamond of cloth at the top of the legs lets one knee come up to the chest without splitting the seam."],
      ["A paper grocery bag", "Its folded sides are gussets too. They lie flat in the pile and open out to give the bag its depth."],
      ["Steel frames", "The flat pieces of steel that tie beams together at a corner are also called gussets. Those add strength, where the ones in clothes add room."],
    ],
    wrong: ["It is a patch that makes the shirt stronger.", "It makes the shirt longer in the one place where the arm needs it. Without it, the whole side of the shirt has to go up with the arm."],
    about: { name: "Gusset", wiki: "https://en.wikipedia.org/wiki/Gusset" }, see: ["textiles/bias", "textiles/dart", "body/joints", "bookbinding/miura-fold"],
  },
};
