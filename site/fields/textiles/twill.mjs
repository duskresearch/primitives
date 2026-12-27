import { lerp, part, smooth } from "../../engine/math.mjs";
import { CUT, G, PIVOT, RIGHT, around, grown, jeans, lean, piece, pieces, rows, stairs, still } from "./_twill.mjs";

const [CX, CY] = CUT, FIRST = [230, 0], LATER = [CX - 48, CY - 280]; // where the jeans stand: at the start, and for the cuff near the end
const LINE = [(144 - 0.5) * G, -PIVOT * G], ARM = 6, tip = (k, d = 1) => [LINE[0] + d * k * ARM * G, LINE[1] - d * ARM * G]; // the line in the reader's hands: its middle, and how many rows it climbs each way
const STEP = ["One thread to the left on every row. The line leans left, halfway to flat", "One thread to the left on every second row. The line leans left and stands steeper", "No step. The stripes stand straight up", "One thread to the right on every second row. The line leans right and stands steeper", "One thread to the right on every row. The line leans right, halfway to flat"];
const down = (b) => [0.052, 0.058, 0.948, b]; // on a phone, down to the words

export default {
  ask: "Where do the slanted lines in your jeans come from?",
  opening: { legs: 0, later: 1, n: 0, thick: 0, stair: 0, wide: 1, k: 1, zig: 1, open: 0, line: 0 },
  frame: [-40, -190, 290, 250], tall: [-40, -190, 290, 330],
  title: { set: { legs: 1, later: 0, wide: 0 }, frame: [246, -296, 414, 412], tall: [300, -336, 290, 450], room: [0.42, 0, 1, 1], tallRoom: [0, 0.058, 1, 0.775] },
  beats: [
    { say: "Look closely. No thread is slanted. Some run straight up and down, and the rest run straight across.", at: "bl", set: { legs: 1, later: 0, thick: 1, wide: 0 }, frame: [280, -176, 106, 66], tall: [300, -180, 66, 107], room: [0, 0, 1, 1] },
    { say: "Weave one row in blue. It goes over two threads, under two, over two, under two.", at: "l", set: { legs: 1, later: 0, thick: 1, wide: 0, n: 1 }, frame: [-34, -110, 210, 150], tall: [-34, -110, 150, 170] },
    { say: "The next row up does the same, but starts one thread later.", at: "l", set: { later: 0, thick: 1, wide: 0, n: 2, stair: 2 }, frame: [-30, -58, 128, 84], tall: [-30, -58, 84, 110] },
    { say: "The row above that starts one later again. Up one row, over one thread, every time. The blue climbs like a staircase.", at: "r", set: { thick: 1, wide: 0, n: 9, stair: 9 }, frame: [-30, -160, 290, 200], tall: [-26, -212, 290, 330] },
    { say: "Step back, and the stairs get too small to see. They close up into slanted lines.", at: "l", size: "l", set: { n: 9, stair: 58 }, frame: [-300, -1000, 1500, 1500], tall: [-300, -1000, 900, 1500] },
    { say: "Step the other way and the lines lean the other way. Change sides every 16 threads and they meet in zigzags. That cloth is called herringbone.", at: "r", set: { n: 9, stair: 58 }, frame: [RIGHT - 1430, -1000, 1500, 1500], tall: [RIGHT - 830, -1000, 900, 1500] },
    { say: "Cut the cloth and look at the ends. A thread needs room to duck between its neighbors. Twill ducks half as often, so eight threads fit where plain weave fits six.", at: "r", set: { open: 1, legs: 1 }, frame: [CX - 77, CY - 68, 190, 136], tall: [CX - 56, CY - 122, 112, 224], tallRoom: down(0.845) },
    { say: "More yarn makes a tougher cloth, so jeans are twill. Their blue goes over three and under one. Each thread dips one step after its neighbor, and your eye joins the dips into lines.", at: "l", set: { open: 1, legs: 1 }, frame: [LATER[0] + 4, LATER[1] - 60, 200, 150], tall: [LATER[0] + 30, LATER[1] - 128, 120, 228], tallRoom: down(0.845) },
  ],
  play: { say: "Drag the end of the line until the stripes stand straight up. No white thread changes sides there, so that cloth would fall apart.", at: "r", set: { legs: 1, open: 0, line: 1 }, frame: [RIGHT - 590, 300, 640, 560], tall: [LINE[0] - 165, 340, 330, 480] },
  thumb: 8, strip: [2, 4, 5, 8],
  handles: [{ key: "k", min: -1, max: 1, step: 0.5, from: 9, keeps: true, label: "How far each row steps over", value: (s) => STEP[Math.round(s.k * 2) + 2], at: (s) => tip(s.k), drag: (p) => (p[0] - LINE[0]) / (ARM * G) }],
  choices: true, buttons: [{ name: "one", label: "One way", from: 9, lasts: 0.8, set: { zig: 0 }, says: "Every line in the cloth leans the same way" }, { name: "zigzag", label: "Zigzag", from: 9, lasts: 0.8, set: { zig: 1 }, says: "The lines change direction every 16 threads and meet in points" }],
  draw(g, s, env) {
    const { look, view: v } = env, ink = (p, w = 2.6) => g.line(p, { stroke: look.wool, width: w + 4.6, alpha: 0.9 }).line(p, { stroke: look.ink, width: w });
    // Things that come and go do it while they are off the page. As the camera starts back, the thick rows close up into the wide cloth, one slanted line after another.
    const left = still(part(s.wide, 0.005, 0.26)), thick = s.wide > 0 ? left.length > 0 : s.thick > 0.97, box = grown(s.wide), turn = lerp(Math.max(-16, v[0] / G), RIGHT / G + 1, s.zig);
    if (s.open > 0.01) pieces(g, look, s.open, env.tall);
    if (s.wide > 0) piece(g, look, box, (i) => s.k * (i < turn ? lean(i) : 1), left, 1 - s.line);
    if (thick) g.with(s.wide > 0 ? { clip: around(box, left), rule: "evenodd" } : {}, () => rows(g, look, s.n));
    if (s.stair > 0.02) ink(stairs(s.stair));
    if (s.legs > (s.later > 0.5 ? 0.92 : 0.5)) g.with({ at: s.later > 0.5 ? LATER : FIRST }, () => jeans(g, look, env));
    if (s.line > 0.01) { const [a, b] = [-1, 1].map((d) => tip(s.k, d * s.line)); ink([a, b], 3); g.dot(a, 5); }
  },
  notes: {
    answer: "They come from the weave, which is called twill. Every row goes over and under the same number of threads as the row before it, but starts one thread later. The crossings climb sideways like stairs. From a step away they join into slanted lines, though no thread is slanted.",
    meet: [
      ["A turned-up cuff", "The threads that run down the leg are dyed blue and the ones that run across are left white. Most of the blue lies outside, so the inside of your jeans is nearly white."],
      ["A herringbone coat", "The step changes direction every few threads, and the lines meet in points. The zigzag looks like the bones of a fish, which is how it got the name."],
      ["Tartan", "Most tartan is woven over two, under two. Look closely where two colors cross and you can see the slant."],
      ["Trench coats", "Gabardine is a tightly packed twill, and its yarn was waterproofed before it was woven, so rain runs off it. Roald Amundsen wore it on his way to the South Pole in 1911."],
    ],
    number: ["4 for 3", "If every thread is round and equally thick, four threads of this twill fit in the space that holds three in plain weave."],
    wrong: ["Slanted lines must be made of slanted threads.", "Every thread runs straight up or straight across. The slant is only the places where they cross, each one a thread over from the last."],
    about: { name: "Twill", wiki: "https://en.wikipedia.org/wiki/Twill" }, see: ["textiles/satin", "textiles/heddle", "textiles/plain-weave", "design/halftone"],
  },
};
