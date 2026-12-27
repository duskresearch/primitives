import { clamp, lerp, rad } from "../../engine/math.mjs";
import { strands } from "./_knitting.mjs";
import { EYE, LEAN, MOST, RIM, blade, fray, grip, head, hook, laddered, leg, loupe, screw, ungrip } from "./_ladder.mjs";

// A loop in a knitted cloth is held by one thing: the loop that was pulled up through it. Take that away and it lets go, which takes away what held the next.
// A reading glass lies on a stocking. The story is told inside the glass, and what happens there runs on down the leg.
const SNIP = [-9.5, -29], AIM = rad(28); // where the scissors cut, and the way they point
export default {
  ask: "Why can one small snag in a stocking run the whole length of the leg?",
  opening: { run: 0, cut: 0, shears: 0, hook: 0, glass: 1 },
  frame: [-310, -920, 960, 1500], tall: [-330, -900, 680, 1350],
  title: { set: { run: 8.4, cut: 1 }, frame: [-800, -330, 1200, 750], tall: [-292, -420, 584, 900], room: [0, 0, 1, 1] },
  beats: [
    { say: "A stocking is knitted from tiny loops, in columns as long as the leg. One column is dyed blue here, so you can follow it.", at: "l", frame: [-310, -920, 960, 1500], tall: [-330, -900, 680, 1350] },
    { say: "Each loop is pulled up through the loop below it. Nothing else holds that lower loop in place.", at: "bl", frame: [-120, -70, 240, 150], tall: [-70, -90, 140, 220], room: [0, 0, 1, 1] },
    { say: "Cut one loop, and it lets go of the loop below.", at: "br", set: { cut: 0.36, shears: 1 }, frame: [-150, -110, 260, 170], tall: [-86, -92, 138, 205], room: [0, 0, 1, 1] },
    { say: "With nothing through it, that loop slips out too. It pulls straight into a bar of yarn.", at: "bl", set: { cut: 1, run: 2 }, frame: [-110, -14, 230, 150], tall: [-69, -42, 138, 205], room: [0, 0, 1, 1] },
    { say: "That frees the next loop, and the next. The bars they leave are the rungs of the ladder.", at: "bl", set: { cut: 1, run: 6 }, frame: [-120, -10, 250, 205], tall: [-69, -26, 138, 215], room: [0, 0, 1, 1] },
    { say: "Each loop held the one below. Once one goes, the run can take the whole leg.", size: "l", at: "l", set: { cut: 1, run: 40 }, frame: [-310, -330, 960, 1880], tall: [-340, -300, 720, 1840] },
    { say: "A loop stays only while another loop runs through it. So a hook can close the ladder, by pulling each rung back through the loop below.", at: "bl", set: { cut: 1, run: 2.45, hook: 1 }, frame: [-116, -28, 250, 165], tall: [-60, -28, 138, 215], room: [0, 0, 1, 1] },
  ],
  play: { say: "Climb the ladder with the hook and close it, rung by rung. Then pull the hook down and lose them all.", at: "l", set: { cut: 1, run: 8, hook: 1, glass: 0 }, frame: [-270, -100, 560, 660], tall: [-170, -90, 340, 580] },
  handles: [{ key: "run", min: 0, max: 12, label: "The hook, up and down the ladder", from: 8, at: (s) => grip(s.run), drag: (p) => ungrip(p[1]), value: (s) => (s.run < 0.5 ? "Every rung is a loop again, up to the cut" : `${Math.round(s.run)} ${Math.round(s.run) === 1 ? "loop has" : "loops have"} let go and ${Math.round(s.run) === 1 ? "lies" : "lie"} open as rungs`) }],
  draw(g, s, env) {
    const { look, view: v } = env, far = Math.max(...[0, 2].flatMap((i) => [1, 3].map((j) => Math.hypot(v[i] - EYE[0], v[j] - EYE[1])))), glass = s.glass > 0.97 && far > RIM - 2;
    const cloth = () => {
      // On a wide screen the yarn is drawn round only from a little nearer than usual, when fewer loops are on the page. In between it keeps the fast way of drawing.
      const q = 6 / g.px, held = q < 11.5 ? q : q < 22 ? 11.5 + (q - 11.5) * 0.03 : Math.min(q, 11.8 + (q - 22) * 1.75); if (!env.tall) g = Object.create(g, { px: { value: 6 / held, writable: true } });
      const { list, ends, first, top } = laddered(look, Math.min(s.run, MOST), s.cut), o = { shadow: 9, soft: false, step: 5, ...(glass ? { view: [Math.max(v[0], EYE[0] - RIM), Math.max(v[1], EYE[1] - RIM), Math.min(v[2], EYE[0] + RIM), Math.min(v[3], EYE[1] + RIM)] } : {}) };
      strands(g, look, list, o); if (ends) ends.forEach((e) => fray(g, look, e, look.yarn));
      if (s.shears > 0) { const back = (1 - s.shears) * 300, open = rad(lerp(17, 0.5, clamp(s.cut / 0.5))), p = [SNIP[0] - Math.cos(AIM) * (112 + back), SNIP[1] - Math.sin(AIM) * (112 + back)]; blade(g, look, p, AIM + open, -1); strands(g, look, first, { ...o, shadow: 0 }); blade(g, look, p, AIM - open, 1); screw(g, look, p); }
      if (s.hook > 0) { const p = head(Math.min(s.run, MOST - 1)), back = (1 - s.hook) * 760; hook(g, look, [p[0] + Math.sin(LEAN) * back, p[1] + Math.cos(LEAN) * back], -LEAN); if (back < 60) strands(g, look, top, { ...o, shadow: 0 }); }
    };
    if (!glass) return cloth();
    leg(g, look, s.run); loupe(g, look, cloth);
  },
  notes: {
    answer: "Each loop in a knitted cloth is held by one thing, the loop pulled up through it. Cut a loop and the one below has nothing through it, so it slips out and frees the next. The columns on either side keep their loops, so the gap runs straight along the column and the freed yarn crosses it like rungs.",
    meet: [["Stockings", "The yarn is fine and slippery and the cloth is pulled tight, so a loop slips out at the smallest tug. Most stockings are knitted from the top band to the toe, so a run like this one heads for the thigh."], ["Nail polish", "A broken yarn can run both ways along its column. That is why a dab of clear nail polish belongs at each end of a run."], ["A dropped stitch", "A knitter who lets one loop fall off the needle finds a ladder below it. A crochet hook brings it back up, rung by rung."], ["Ladders on purpose", "Some knitters drop a loop and let it run all the way down. The row of bars becomes the pattern."]],
    wrong: ["A run is a tear that keeps on tearing.", "Only the first loop is broken. Every loop after it slips out whole, which is why it leaves a neat bar of yarn and why a hook can put it back."],
    about: { name: "Knitting", wiki: "https://en.wikipedia.org/wiki/Knitting" }, see: ["textiles/knit-stitch", "textiles/rib"],
  },
};
