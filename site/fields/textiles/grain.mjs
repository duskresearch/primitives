import { deg, lerp, rad, turn } from "../../engine/math.mjs";
import { ARROW, HEM, bolt, legAt, pattern, plumb, shears, trousers } from "./_grain.mjs";

// Threads keep their length, so a weight can only swing them. Cut straight, they hang straight. Cut crooked, they swing and take the seams along.
const LOAD = 1.6, X = (s, tall) => (tall ? lerp(350, 292, s.near) : lerp(650, 622, s.near)), D = 650, T = 350;
const crooked = { skew: 16, right: 16 };
export default {
  ask: "Why is there an arrow on every sewing pattern?",
  thumb: 0, strip: [1, 2, 4, 7],
  opening: { skew: 0, right: 0, load: 1, near: 0 },
  frame: [-262, -290, 524, 580], tall: [-150, -285, 300, 560],
  title: { set: { skew: -16 }, frame: [-262, -262, 524, 480], tall: [-150, -285, 300, 540], room: [0.42, 0, 1, 1] },
  beats: [
    { say: "This paper is the pattern for the front of one pants leg. The red arrow says which way to lay it on the cloth.", at: "l", room: [0.36, 0, 1, 1], set: {} },
    { say: "Cloth is two sets of threads that cross. The blue ones belong to the set that runs the whole length of the roll, and the arrow lies along them.", at: "bl", room: [0, 0, 1, 1], set: {}, frame: [-106, 170, 212, 132], tall: [-36, 200, 72, 110] },
    { say: "Cut that way, the legs hang with every blue thread straight down, like a string with a weight on it. Cloth barely stretches along a thread, so the legs keep their shape.", at: "r", set: {}, frame: [D - 180, -305, 400, 600], tall: [T - 142, -330, 325, 610] },
    { say: "Now lay the pattern on crooked. The same threads cross it at a slant.", at: "l", room: [0.36, 0, 1, 1], set: { ...crooked, load: 0 }, frame: [-262, -290, 524, 580], tall: [-150, -285, 300, 560] },
    { say: "Here is the crooked leg sewn up, next to a straight one. Its seams still run down the sides.", at: "r", set: { ...crooked, load: 0 }, frame: [D - 160, -40, 370, 330], tall: [T - 142, -145, 325, 430] },
    { say: "Then the brass chain in the hem pulls down. The slanted threads hardly stretch, so they swing toward straight down and carry the cloth along.", at: "r", set: { ...crooked } },
    { say: "The seam goes along, around to the front, and the leg twists.", at: "r", size: "l", set: { ...crooked }, frame: [D + 22, 100, 136, 172], tall: [T + 14, 80, 120, 190] },
    { say: "Tailors call the direction of the long threads the grain. Point the arrow along it and the threads already hang straight down, so the weight has nothing left to swing.", at: "br", set: { near: 1 }, frame: [-192, -300, 1050, 600], tall: [-118, -330, 566, 640] },
  ],
  play: { say: "The pattern has slipped. Turn the arrow until the leg on the right hangs straight. The hem is extra heavy here, so the twist is easy to see.", at: "br", set: { ...crooked, near: 1 } },
  handles: [{ key: "skew", min: -20, max: 20, label: "Tilt of the pattern, in degrees", from: 9, value: (s) => { const a = Math.round(Math.abs(s.skew)), t = Math.round(Math.abs(deg(legAt([0, 0], 1, s.skew, LOAD).turned(HEM)))); return a ? `The arrow is ${a} degrees off the blue threads. At the hem, the seam of the leg on the right has moved ${t} degrees around` : "The arrow lies along the blue threads, and the leg on the right hangs straight"; }, at: (s) => turn([0, ARROW], rad(s.skew)) }],
  draw(g, s, env) {
    const { look, tall, view, hands } = env, x = X(s, tall), half = tall ? 158 : 262;
    if (view[0] < half + 20) {
      bolt(g, look, half, -700, 700);
      pattern(g, look, [0, 0], s.skew);
      if (tall) shears(g, look, [84, lerp(540, 438, s.near)], rad(-112), 26); else shears(g, look, [190, lerp(158, 112, s.near)], rad(-110), 26);
    }
    if (view[2] > x - 180) {
      trousers(g, look, [x, 0], [0, hands ? s.skew : s.right], s.load * LOAD, { left: tall ? 140 : 190, right: 1400 });
      plumb(g, look, [x + (tall ? lerp(152, 139, s.near) : 152), -272], 470);
    }
  },
  notes: {
    answer: "The arrow marks the grain, the direction of the long threads in the cloth. Cloth barely stretches along a thread, so threads that hang straight down carry the weight and keep their place. Cut the piece a little crooked and its threads swing toward straight down, pulling the seams around with them.",
    meet: [
      ["Jeans", "The weave of denim leans to one side, so a leg can twist as it shrinks in the wash. Many mills pull the cloth crooked beforehand, the way it would turn in the wash, so it has little turning left to do."],
      ["Chanel jackets", "A fine metal chain is sewn inside the hem. Its weight keeps the jacket hanging straight."],
      ["Curtains", "To cut a true edge, a curtain maker pulls one thread out of the cloth and cuts along the gap it leaves."],
      ["Old T-shirts", "A side seam that has crept around to the front looks the same, but the cause is different. The yarn was twisted, and washing let its loops lean."],
    ],
    wrong: ["The arrow shows which way is up.", "It shows which way the long threads run. It often has a point at both ends, because turning the paper upside down leaves the threads running the same way."],
    about: { name: "Grain (textile)", wiki: "https://en.wikipedia.org/wiki/Grain_(textile)" }, see: ["textiles/bias", "joinery/grain", "bookbinding/paper-grain"],
  },
};
