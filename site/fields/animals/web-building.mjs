import { lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { ARRIVED, dawn, drift, goingHome, grip, gripped, inStory, isGone, leaps, onRail, PLACES, poster, silk, spider, tooWide, web, where, windFor, yours } from "./_web-building.mjs";

// A garden spider builds her web at dawn, 1 unit to the millimeter. Every thread hangs in one order of building (_web-building.mjs), and s.T is the place in that order, which is not the number of the step.
const flood = "river", ALLOF = [-176, -166, 372, 366], TALL = [-152, -224, 306, 470];
/** What is true where she is now, without the dry spiral. */
const without = (s) => { const n = tooWide(s); return n ? `${n} of the 28 gaps ${n === 1 ? "is" : "are"} too wide for her to step across` : "she can step across every gap, all the way around"; }, upper = (t) => t[0].toUpperCase() + t.slice(1);

export default {
  ask: "How does a spider string a web between two branches she can’t jump to?",
  live: true, still: 0.6,
  opening: { T: 1, poster: 0, wind: 1, sun: 0.3, left: 0, place: 3, bridge: 1 },
  frame: [-214, -204, 152, 118], tall: [-206, -226, 112, 196],
  title: { flood, set: { poster: 1, sun: 1 }, frame: [-360, -118, 376, 235], tall: [-140, -120, 180, 230], room: [0, 0, 1, 1], at: "bl" },
  beats: [
    { say: "A garden spider sits on a branch. The next one is more than ten times her own length away, and she can’t jump or fly.", at: "r", flood, set: { T: 1, sun: 0.35 } },
    { say: "She lets a thread out into the breeze. It drifts until it catches on something.", at: "bl", flood, set: { T: 2, sun: 0.35 }, frame: [-182, -196, 384, 226], tall: [-176, -250, 366, 520] },
    { say: "She pulls it tight\nand walks across.", size: "l", at: "bl", flood, set: { T: 3, sun: 0.4 }, frame: [-34, -206, 238, 150], tall: [20, -292, 172, 270] },
    { say: "On the way she rolls up the first thread and leaves a stronger one behind her. Going back, she hangs a loose line below it.", at: "bl", flood, set: { T: 3.372, sun: 0.42 }, frame: [-172, -204, 270, 150], tall: [-178, -272, 200, 290] },
    { say: "The start differs from web to web. This time she drops from the middle of the loose line and pulls it tight into a Y. Where the three threads meet, the web will have its center.", at: "r", flood, set: { T: 4, sun: 0.45 }, frame: [-176, -170, 372, 396], tall: [-176, -240, 366, 500] },
    { say: "Frame and spokes grow together. She walks out along one spoke with a thread behind her, takes a few steps down the frame, and ties it there. On the way back she swaps it for the final one.", at: "l", flood, set: { T: 5, sun: 0.55, left: 1 }, frame: [36, -14, 110, 92], tall: [42, -24, 92, 112] },
    { say: "25 to 30 spokes meet in the middle. Near the edge they stand too far apart for her to step across.", at: "l", flood, set: { T: 6, sun: 0.6, left: 1 }, frame: [6, -118, 118, 92], tall: [10, -128, 100, 128] },
    { say: "So she goes back to the middle and winds a wide spiral of dry thread outward. Now there is a bridge across every gap.", at: "r", flood, set: { T: 7, sun: 0.7 }, frame: ALLOF, tall: TALL },
    { say: "At the edge she turns around. She walks back on the dry spiral, lays a sticky one beside it in close rows, and cuts away each dry piece as she reaches it.", at: "l", flood, set: { T: 9, sun: 0.9, left: 1 }, frame: [-62, 62, 104, 76], tall: [-58, 60, 76, 92] },
    { say: "In midair she can only go where there is thread. Each line was the road to the next, and the last one is the trap.", at: "l", flood, set: { T: 10, sun: 1 }, frame: [-164, -160, 336, 330], tall: [-122, -190, 244, 390] },
  ],
  play: { say: "What if there were no dry spiral? Take it away. Red steps are too wide for her. Pull her inward until there are none.", at: "r", flood, set: { T: 11, sun: 1 }, frame: [-136, -128, 265, 288], room: [0, 0, 0.6, 1], tall: [-108, -170, 216, 352] },
  handles: [
    { key: "wind", min: 0, max: 1, label: "The breeze, from still air to the breeze in the story", from: 2, to: 2, at: (s, env) => drift(2, s.wind, env.t).tip, drag: windFor, value: (s) => (drift(2, s.wind, 0).caught ? "The breeze carries the thread to the far branch, and it catches" : "The breeze is too weak. The thread hangs down and does not reach the far branch") },
    { key: "place", min: 0, max: PLACES - 1, step: 1, glide: true, keeps: true, label: "Her place on the spoke, from the edge toward the middle", from: 11, at: (s) => grip(where(s)), drag: (p, s) => { const off = (i) => Math.abs(where({ ...s, place: i }) - gripped(p)); let b = 0; for (let i = 1; i < PLACES; i++) if (off(i) < off(b)) b = i; return b; },
      value: (s) => `Place ${Math.round(s.place) + 1} of ${PLACES} from the edge. ${isGone(s) ? upper(without(s)) : "The dry spiral bridges every gap"}` },
  ],
  buttons: [{ name: "away", label: "Take it away", from: 11, lasts: 1, set: { bridge: 0 }, says: (s) => `The dry spiral is gone. From here ${without(s)}` }, { name: "back", label: "Bring it back", from: 11, lasts: 1, set: { bridge: 1 }, says: "The dry spiral is back, and it bridges every gap" }],
  thumb: 0, strip: [2, 5, 7, 9],
  draw(g, s, env) {
    const { look, t, tall, view } = env, hot = mix(look.carmine, look.ember, 0.22);
    g.flood(look.river); dawn(g, look, s.sun, view, tall);
    let W, B, lit = 0; const last = !s.poster && s.T > 10; // lit: how red her two front legs are
    if (s.poster > 0) { W = poster(s.poster); B = goingHome(s.poster, W, t); }
    else if (!last) { W = web(s.T, s.wind, t); B = inStory(s.T, W, t); lit = Math.min(B.air[0], B.air[1]) * part(s.T, 5.9, 6) * (1 - part(s.T, 6, 6.1)); }
    else { W = yours(s.bridge); W.sticky = lerp(web(10).sticky, W.sticky, smooth(part(s.T, 10, ARRIVED))); B = onRail(where(s), W, t); }
    silk(g, look, W, { view, tall, dew: s.poster ? 0.5 : part(s.T, 9, 10), veil: tall ? [0, 0] : [s.left, 0], quick: env.moving && env.weak }); // the web thins out where the words stand
    if (last) { const show = isGone(s) ? smooth(part(s.bridge, 0.5, 0)) * smooth(part(s.T, 10.3, ARRIVED)) : 0; leaps(g, look, where(s), show, hot); lit = show > 0 && tooWide(s) ? lerp(0.08, 1, show) : 0; } // the red steps and the red legs come and go together
    spider(g, look, { at: B.at, heading: B.heading, feet: B.feet, lit: range(8, (i) => (i < 2 ? lit * lerp(1, 0.6, part(g.px, 0.3, 0.7)) : 0)), hot });
  },
  notes: {
    answer: "A garden spider lets the breeze carry a thread to the other branch, and walks over on it. Then she builds in order: spokes that meet in the middle, a wide spiral of dry thread to walk on, and last a close spiral that is sticky. In midair she can only go where there is thread, so each line is the road to the next.",
    meet: [["A boy with a kite", "In 1848 Homan Walsh flew a kite across the gorge at Niagara. Its string pulled over a cord, the cord a rope, and in the end a wire cable for the first bridge there."], ["The next night", "She usually takes the web down, eats the silk and spins a new one. The outer threads can stay, so she needs the breeze again only when she moves."], ["A web with curls", "Look closely at a new web. [Tiny tufts of silk](https://britishspiders.org.uk/system/files/library/090601.pdf) on the spokes show where the dry spiral was."], ["Skylab", "In 1973 two garden spiders, Arabella and Anita, spun webs aboard the American space station."]],
    number: ["14 m", "[A young garden spider walks](https://archive.org/details/biostor-140473) about 14 meters to spin one web in a frame 16 centimeters wide and 18 high, once the first threads are up.", "The first threads of a garden spider’s web"],
    wrong: ["A spider shoots her first thread across.", "She lets it out, and moving air carries it. Where it lands is up to the wind."],
    about: { name: "Orb-weaver spider", wiki: "https://en.wikipedia.org/wiki/Orb-weaver_spider" }, see: ["animals/spider-web", "architecture/suspension-bridge", "weather/dew-point", "animals/honeycomb"],
  },
};
