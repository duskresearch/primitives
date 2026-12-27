import { clamp, phase } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { onMap, pin } from "./parts.mjs";
import { CM, WALK_CM, ground, landShadow, ratio, realLand, ruler, sheetOf, steady, tiles } from "./_map-scale.mjs";

// The paper, the ruler and the walk never change. Only the scale does. `log` is the power of ten: 4 is 1 to 10,000.
// `land` 1 is the block of real ground standing on its centimeter, 0 is lifted off the page. `sheet` 0 is the map pulled out from under the ruler.
const L50 = Math.log10(50000), L250 = Math.log10(250000);
const WIDE = [-346, -626, 1372, 960], TALL = [-86, -926, 972, 1640], LEFT = [-0.115, 0.07, 0.645, 1], RIGHT = [0.35, 0.07, 1.095, 1];
/** The room above the words on a phone, for that many lines. It is written out here because steady() has to know it. */
const over = (lines) => [0.051, 0.074, 0.949, 0.865 - 0.024 * lines];
const map = {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "How much land fits in one centimeter of a map?",
  opening: { log: 4, pitch: 90, yaw: 0, land: 0, sheet: 1, tiles: 0, pin: 0, down: 0 },
  frame: WIDE, tall: TALL,
  title: { set: { land: 1, pitch: 35, yaw: -9 }, frame: [-1, -29, 46, 44], room: [0.37, 0.08, 0.98, 0.74], tall: [-8, -38, 56, 60], tallRoom: [0, 0.22, 1, 1], at: "tl", flood: "paper", on: "paper" },
  beats: [
    { say: "A walk crosses a farm track, next to three small boxes. The dashed square is one centimeter of the map, up close.", at: "l", flood: "paper", set: {}, room: [0.35, 0, 1.04, 1], frame: [-32, -36, 92, 96], tall: [-7, -37, 54, 97], tallRoom: over(3) },
    { say: "This is the land inside that square. It is 100 meters across, and the boxes are houses. The map leaves out the trees, the crop and the person walking.", at: "l", flood: "paper", set: { land: 1, pitch: 40, yaw: -14 }, room: [0.35, 0, 1.06, 1], frame: [0, -28, 42, 30], tall: [6, -32, 30, 40], tallRoom: over(4) },
    { say: "Every centimeter on the sheet stands for the same 100 meters. The straight part of the walk is 20 centimeters long, so on the ground it is 2 kilometers.", at: "l", room: RIGHT, set: { land: 1 }, frame: WIDE, tall: TALL, tallRoom: over(4) },
    { say: "There are 10,000 centimeters in 100 meters, so the scale is written 1 to 10,000. Any distance on the ground is 10,000 times as long as it is on this paper.", at: "bl", set: {}, frame: [-60, 80, 640, 270], tall: [-40, -167, 520, 857], tallRoom: over(4) },
    { say: "To show more land,\neverything has to shrink.", size: "l", at: "r", room: [-0.165, 0.07, 0.595, 1], set: { log: L50 }, frame: WIDE, tall: TALL, tallRoom: over(2.5) },
    { say: "One centimeter is now 500 meters. A house would be a quarter of a millimeter long, almost too small to see, and the mapmaker draws the village as one dark shape.", at: "bl", flood: "paper", set: { log: L50, down: 22 }, frame: [-108, -46, 166, 104], tall: [-22, -70, 104, 130], tallRoom: over(4) },
    { say: "Here one centimeter is two and a half kilometers. The farm track is gone, the village is a dot, and the 2 kilometers of the walk take up 8 millimeters.", at: "l", room: RIGHT, set: { log: L250 }, frame: WIDE, tall: TALL, tallRoom: over(4) },
    { say: "One centimeter can hold three houses, a village or a whole hill. The mapmaker chooses. The paper stays the same size, so the more land it shows, the less room there is for each thing on it.", at: "l", room: [0.352, 0.05, 1.01, 1], set: { log: L250, sheet: 0, tiles: 1 }, low: { frame: [-33, -50, 176, 148] }, frame: [-33, -36, 176, 134], tall: [-12, -124, 100, 188], tallRoom: over(5) },
  ],
  play: { say: "Drag the pin until the straight part of the walk, all 2 kilometers of it, fits into one centimeter. Then read the scale in the margin.", at: "r", room: LEFT, set: { log: 4.4, sheet: 1, tiles: 0, pin: 1 }, frame: WIDE, tall: TALL, tallRoom: over(4) },
  handles: [{ key: "log", min: 4, max: L250, label: "Scale of the map", from: 9, value: (s) => `1 to ${ratio(s.log)}. One centimeter is ${ground(s.log)}, and the straight part of the walk is ${WALK_CM(s.log).toFixed(1)} centimeters long`, at: (s) => [WALK_CM(s.log) * CM, 0], drag: (p) => Math.log10(200000 / clamp(p[0] / CM, 0.8, 20)) }],
  thumb: 0, strip: [2, 3, 5, 8],
  draw(g, s, env) {
    const { look, tall, px, view } = env, at = steady(map, env), box = tall ? [-60, -900, 860, 560] : [-320, -600, 1000, 240], red = clamp(5 * px, 1.1, 5);
    const scale = tall ? 1 - phase((box[3] + 108 + at[1] - view[1]) / px / at[2], 0.81, 0.87) : 1; // the scale line fades before it can slide under the words
    const top = view[1] - at[1], away = 1 - s.land, off = (box[3] + 190 - top) * (1 - s.sheet), lens = { yaw: s.yaw, pitch: s.pitch };
    g.with({ at }, () => {
      const w = space(g, lens);
      if (s.sheet > 0.002) onMap(w, () => g.with({ at: [0, -off] }, () => sheetOf(g, look, s.log, box, { red, big: tall, scale, far: clamp((px - 0.3) * 8), specks: s.down / 22 })), 0, { layer: 0 });
      const mark = (1 - phase(px, 0.1, 0.3)) * (1 - phase(s.log, 4, 4.1)); if (mark > 0.01) onMap(w, () => g.line([[0, 14], [0, -26], [40, -26], [40, 14]], { stroke: look.edge, width: 1.6, dash: [7, 6], alpha: 0.75 * mark }), 0, { layer: 0.5 }); // the centimeter that is about to be opened up
      if (s.land > 0.002) landShadow(w, look, away);
      if (s.tiles > 0.002) onMap(w, () => tiles(g, look, s.tiles, view[2] - at[0], tall), 0, { layer: 1 });
      w.done();
      if (s.land > 0.002) realLand(space(g, { ...lens, at: [6 * away, -(30 - top) * away ** 1.5] }), look); // lifted off like a lid
      ruler(space(g, lens), look, { top: 14 + s.down, name: tall ? 0 : 1 - Math.max(s.land, s.tiles, s.down / 22), big: tall && px > 1.4, deep: tall ? 84 + 46 * s.tiles : 84 }).done();
      if (s.pin > 0.01) pin(g, look, [WALK_CM(s.log) * CM, 0], { h: 60 * Math.max(1, px * 0.9), alpha: phase(s.pin, 0.55, 1) });
    });
  },
  notes: {
    answer: "As much as the mapmaker chooses. On a map drawn at 1 to 10,000, every centimeter stands for 100 meters. At 1 to 250,000 it stands for two and a half kilometers, so more land fits on the paper and more detail has to be left out.",
    meet: [
      ["Walking maps", "Britain's orange Explorer maps are printed at 1 to 25,000, so 4 centimeters of paper is one kilometer. That is large enough to show footpaths."],
      ["Model trains", "The most common model railroads are built at 1 to 87. A real locomotive 20 meters long becomes a model 23 centimeters long."],
      ["A map as big as the country", "In a Lewis Carroll story, mapmakers draw a map at one mile to the mile. Farmers complain that it would block the sunlight, so people use the country itself instead."],
    ],
    number: ["1:24,000", "The scale of the classic detailed maps of the United States. At that scale one inch of paper is exactly 2,000 feet of ground, and it took more than 50,000 sheets to cover every state except Alaska."],
    wrong: ["A large-scale map shows a large area.", "It shows a small area, drawn large. The scale is a fraction, and one 10,000th is bigger than one 250,000th. So a map of a village is large scale and a map of the world is small scale."],
    about: { name: "Scale (map)", wiki: "https://en.wikipedia.org/wiki/Scale_(map)" }, see: ["cartography/mercator-projection", "design/vector-and-pixel", "cartography/contours"],
  },
};
export default map;
