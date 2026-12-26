import { dot, polar, rad } from "../../engine/math.mjs";
import { GAP, HALF, cord, dress, hinged, pullFor, rack } from "./_bias.mjs";

// Four sticks and twenty-two threads that never change length. Pull on a corner and only the angle between them can change.
const axis = (tall) => (tall ? 90 : 0), DRESS = (tall) => [0, tall ? 1470 : 1000];
export default {
  ask: "Why does cloth stretch when you pull it corner to corner?",
  thumb: 0, strip: [1, 2, 4, 8],
  opening: { pull: 0, turn: 0, ghost: 0, arc: 0, cling: 0 },
  frame: [-322, -178, 644, 356], tall: [-170, -330, 340, 640],
  title: { set: { pull: 0.3 }, frame: [-425, -207, 720, 450], tall: [-200, -290, 400, 560], room: [0, 0, 1, 1] },
  beats: [
    { say: "This cloth is woven in a frame of four sticks, hinged at the corners. Pull it along its threads and nothing gives, because every thread is already straight.", at: "l", set: { turn: 45 }, frame: [-205, -205, 400, 410], tall: [-190, -250, 380, 500] },
    { say: "Pull on two corners instead, and the cloth gives at once.", size: "l", at: "bl", set: { pull: 0.75 }, frame: [-322, -178, 644, 356], tall: [-170, -330, 340, 640] },
    { say: "Let go, and look at one crossing. The blue thread and the pale thread meet square on.", at: "bl", room: [0, 0, 1, 1], set: { arc: 1 }, frame: [-34, -21, 68, 42], tall: [-21, -26, 42, 60] },
    { say: "Pull again, and neither thread gets longer. They turn against each other, like the blades of scissors.", at: "bl", room: [0, 0, 1, 1], set: { arc: 1, pull: 0.75 } },
    { say: "Every square gap leans into a diamond.\nA diamond is longer than the square\nit came from, and narrower.", at: "bl", room: [0, 0, 1, 1], set: { pull: 0.75, ghost: 1 }, frame: [-385, -262, 744, 526], tall: [-240, -330, 480, 660] },
    { say: "As the cloth stretches, the gaps close. Once the threads lie side by side they have no room left to turn, and the cloth stops.", at: "br", room: [0, 0, 1, 1], set: { pull: 1 }, frame: [20, -60, 170, 106], tall: [-52, 30, 104, 150] },
    { say: "Tailors call this slant the bias. This dress is cut on it, with every thread running at a slant, and it starts as a straight sack.", at: "l", set: { cling: 0 }, frame: [-250, 426, 500, 1268], tall: [-280, 868, 560, 1340] },
    { say: "Its own weight pulls it down, and its squares turn into diamonds. The dress grows longer and narrower until it meets the body.", at: "l", set: { cling: 1 } },
    { say: "No thread in the dress has stretched. The threads turned, the squares leaned over, and that alone made it longer and narrower, most of all at the waist.", at: "bl", room: [0, 0, 1, 1], set: { cling: 1 }, frame: [-190, 860, 380, 240], tall: [-150, 1330, 220, 300] },
  ],
  play: { say: "Pull the corner until the cloth locks.\nThat is as far as its threads can turn.", at: "bl", room: [0, 0, 1, 1], set: { pull: 0.2, cling: 0 }, frame: [-380, -232, 700, 500], tall: [-240, -330, 480, 660] },
  handles: [{ key: "pull", min: 0, max: 1, label: "How far the corner is pulled", from: 10, value: (s) => { const F = rack(s.pull); return `${Math.round(F.phi)} degrees between the threads. The cloth is ${Math.round((F.long - 1) * 100)}% longer from corner to corner${s.pull > 0.98 ? ", and locked" : ""}`; }, at: (s, env) => rack(s.pull, axis(env.tall)).tip, drag: (p, s, env) => pullFor(dot(p, polar(1, rad(axis(env.tall))))) }],
  draw(g, s, env) {
    const { look, tall, view } = env, ax = axis(tall), q = Math.round(s.pull * 120) / 120, F = rack(q, ax, s.turn), d = polar(1, rad(ax)), n = polar(1, rad(ax + 90));
    if (view[1] < 700) g.with({ at: [0, tall ? 0 : -Math.max(0, view[1] - 110) * 1.4] }, () => { // on its way to the dress the camera leaves the frame behind, so no corner of it hangs over the dress
      if (s.ghost > 0) { const h = HALF * Math.SQRT2 + 24, sq = [[h, 0], [0, h], [-h, 0], [0, -h]]; g.poly(sq, { fill: look.shadow, alpha: 0.1 * s.ghost }).poly(sq, { stroke: look.ink, width: 1.4, dash: [5, 5], alpha: s.ghost * 0.8 }); }
      const on = (t) => Math.max(0, 1 - Math.abs(t) / 6), pull = (e, r) => { for (const m of [-1, 1]) cord(g, look, [e[0] * r * m, e[1] * r * m], [e[0] * m, e[1] * m]); };
      if (on(s.turn) > 0) g.with({ alpha: on(s.turn) }, () => pull(d, dot(F.tip, d))); // corner to corner
      if (on(s.turn - 45) > 0) g.with({ alpha: on(s.turn - 45) }, () => pull([0, 1], HALF)); // along the threads
      hinged(g, look, F, [q, ax, s.turn.toFixed(1)].join());
      if (s.arc > 0) g.label(`${Math.round(F.phi)}\u00b0`, F.at(-GAP / 2, -GAP / 2), { size: env.tall ? 19 : 22, bold: true, alpha: s.arc, halo: env.look.ground });
      if (s.ghost > 0) {
        const l = `${Math.round((F.long - 1) * 100)}% longer`, w = `${Math.round((1 - F.wide) * 100)}% narrower`, o = { size: tall ? 15 : 17, bold: true, alpha: s.ghost };
        if (tall) g.label(l, [64, -262], { ...o, anchor: "start" }).label(w, [92, 168], { ...o, anchor: "start" }); else g.label(l, [F.tip[0] - 32, -42], { ...o, anchor: "start" }).label(w, [0, -Math.abs(dot(F.side, n)) - 44], { ...o, anchor: "middle" });
      }
    });
    if (view[3] > (tall ? 900 : 420)) dress(g, look, DRESS(tall), s.cling);
  },
  notes: {
    answer: "Pulled along its threads, cloth has nothing to give. Pulled from corner to corner, on the bias, the two sets of threads turn against each other. Each square gap leans into a diamond, longer and narrower than before. No thread stretches, so the cloth can go on until its threads lie side by side.",
    number: ["45\u00b0", "The slant where cloth gives most, halfway between its two sets of threads. Tailors call it the true bias."],
    meet: [
      ["Neckties", "Most are cut on the bias. That lets the cloth give when you tie the knot and slide it up, and fall flat again when you undo it."],
      ["Edges of quilts", "The narrow strip sewn around a curved edge is cut on the bias, so it can bend around the corner without puckering."],
      ["Madeleine Vionnet's dresses", "In the 1920s and 1930s this Paris designer cut whole dresses on the bias. They follow the body closely because the cloth gives."],
      ["Medieval hose", "Before knitted stockings were common, the cloth for legs was cut on the bias so that it could fit closely and still bend at the knee."],
    ],
    wrong: ["The threads stretch.", "They hardly change at all. Pull a handkerchief corner to corner and look closely. The threads stay as long as they were, and the holes between them change shape."],
    about: { name: "Bias (textile)", wiki: "https://en.wikipedia.org/wiki/Bias_(textile)" }, see: ["textiles/grain", "architecture/triangulation"],
  },
};
