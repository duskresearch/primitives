import { dist } from "../../engine/math.mjs";
import { N, grip, sack, startEnd } from "./_chainstitch.mjs";

const PULLED = { hook: 0, feed: 1, pull: 1, red: 1 };

export default {
  ask: "How can one pull on a thread open a whole sack?",
  opening: { q: N, hook: 0, feed: 0, pull: 0, tug: 0, hold: 0, cinch: 0, far: 0, hang: 1, side: 1, one: 0, red: 0 },
  frame: [-120, -110, 940, 1000], tall: [-112, -120, 920, 1000],
  title: { set: { side: 0 }, frame: [-150, -110, 960, 1000], tall: [-112, -120, 920, 1000], tallRoom: [0, 0.07, 1, 0.8], room: [0.4, 0.05, 1.02, 1.02] },
  beats: [
    { say: "One thread closes the whole sack. Every loop comes up through the one before it and lies across its end, as the red one does.", set: { one: 1 }, frame: [-108, -72, 214, 160], tall: [-70, -130, 148, 232], at: "l" },
    { say: "Pull the end where the row began. The first loop tightens around the second, and nothing comes undone.", set: { cinch: 1, far: 1, hang: 0 }, frame: [-232, -80, 262, 164], tall: [-68, -16, 140, 240], at: "bl" },
    { say: "Follow the row to its other end. A steel hook reaches down through the last loop and catches the thread behind it.", set: { q: N + 0.3, hook: 1, feed: 1, hang: 0 }, frame: [780, -92, 270, 170], tall: [-74, -1034, 148, 236], at: "bl" },
    { say: "It pulls a new loop, the red one, up through the old. That is the whole stitch, again and again.", set: { q: N + 1, hook: 1, feed: 1, hang: 0, red: 1 }, frame: [826, -62, 196, 124], tall: [-58, -1012, 116, 186], at: "bl" },
    { say: "Nothing holds the last loop.", size: "l", set: { ...PULLED, q: N + 1, tug: 1, hang: 0 }, frame: [814, -104, 272, 172], tall: [-78, -1050, 150, 240], at: "br" },
    { say: "Pull the thread and it slips out. It was all that held the loop before it, so that one goes too, then the next, all down the row.", set: { ...PULLED, q: 4.1, tug: 1, side: 0 }, frame: [-120, -190, 980, 1080], tall: [-112, -290, 920, 1180], tallRoom: [0, 0, 1, 0.84], room: [0, 0, 0.66, 1.02], at: "r" },
  ],
  play: { say: "Open the whole sack from one end. Then try it from the other.", at: "r", set: { ...PULLED, q: 9.35, hold: 1, side: 0 }, frame: [-310, -300, 1290, 1180], room: [0, 0.03, 0.64, 1], tall: [-196, -590, 1130, 1500], tallRoom: [0, 0.08, 1, 0.86] },
  handles: [
    { key: "q", min: 0, max: N, label: "Loops still standing", from: 7, value: (s) => (s.q < 0.5 ? "The seam is open from end to end" : `${Math.ceil(s.q)} of ${N} loops still stand`), at: (s, env) => grip(s.q, env.tall), drag: (p, s, env) => { let best = s.q, d = Infinity; for (let i = 0; i <= 160; i++) { const q = (i / 160) * N, k = dist(grip(q, env.tall), p); if (k < d) { d = k; best = q; } } return best; } },
    { key: "cinch", min: 0, max: 1, label: "Pull the starting end", from: 7, value: (s) => (s.cinch > 0.5 ? "The first loop is pulled tight and nothing comes undone" : "The starting end hangs loose"), at: (s, env) => startEnd(s.cinch, env.tall) },
  ],
  draw(g, s, env) {
    // on a phone the row stands on end for the close views
    const turn = env.tall ? (-Math.PI / 2) * s.side : 0, [x0, y0, x1, y1] = env.view, low = Math.max(...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => y * Math.cos(turn) - x * Math.sin(turn)));
    g.with({ rot: turn }, () => sack(g, env.look, s, { low, tall: env.tall, woven: env.tall ? 14 : 34, hang: s.hang * (env.tall ? 1 - s.side : 1) }));
  },
  notes: {
    answer: "The seam is one thread worked into a row of loops. Each loop comes up through the one before it and lies across its end, so every loop is held by the next. The last loop has nothing holding it. Pull its thread and it slips out, which frees the loop before it, and so on down the row.",
    meet: [
      ["Sacks of flour, charcoal and pet food", "Many are closed this way on purpose. The tail at one corner is the end of the row. Pull the right one and the whole top opens without scissors."],
      ["Crochet", "Most pieces start with the same row of loops, made with a hook and no cloth. Pull the yarn and it comes undone."],
      ["Caving ropes", "Cavers loop a long rope through itself the same way, so it can be carried or washed without tangles. One pull and it is a plain rope again."],
      ["Embroidered silk", "Chinese embroiderers were drawing lines in chain stitch about three thousand years ago."],
    ],
    number: ["1830", "The year Barthélemy Thimonnier, a French tailor, got a patent for the first sewing machine to be put to real work. Its barbed needle went down through the cloth, caught the thread and pulled up a loop."],
    wrong: ["A seam that opens with one pull must be weak.", "It holds firm when something tugs on the cloth, and pulling its first loop only makes it tighter. It opens only from the last loop, or from a loop where the thread is cut."],
    about: { name: "Chain stitch", wiki: "https://en.wikipedia.org/wiki/Chain_stitch" }, see: ["textiles/ladder", "textiles/lockstitch", "objects/zipper"],
  },
};
