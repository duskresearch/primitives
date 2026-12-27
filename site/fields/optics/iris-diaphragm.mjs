import { drawIris, knob, view } from "./_iris-diaphragm.mjs";

export default {
  ask: "How does a ring of flat blades make a hole that looks round at any size?",
  opening: { yaw: 0, pitch: 34, open: 11, leaves: 12, a: 0, b: 0, c: 0, ring: 1, cover: 1, light: 0.9, mark: 0 },
  frame: [-180, -165, 410, 325], tall: [-140, -190, 370, 380],
  title: { set: { yaw: -14, pitch: 43, open: 5.4, ring: 0, cover: 0, light: 1 }, room: [0, 0, 1, 1], frame: [-441, -163, 565, 353], tallRoom: [0, 0.06, 1, 0.8], tall: [-152, -170, 304, 330] },
  beats: [
    { say: "This is the iris inside a camera lens. Light comes through the hole in the middle.", at: "l", set: { pitch: 62, open: 14 }, frame: [-180, -165, 410, 325], tall: [-98, -180, 328, 360] },
    { say: "The hole can close down to a pinpoint, and it looks round the whole way.", at: "r", set: { pitch: 62, open: 2.4, light: 1 }, frame: [-180, -165, 410, 325], tall: [-100, -120, 200, 250] },
    { say: "Taken apart, it is a painted cover, a ring that turns, twelve thin blades and a housing.", at: "l", set: { yaw: -16, pitch: 24, a: 1, b: 1, c: 1, open: 10, light: 0.4 }, frame: [-185, -285, 405, 400], tall: [-176, -290, 385, 420] },
    { say: "Every blade is the same curved strip. One end sits on a pin that never moves.", at: "r", set: { pitch: 84, cover: 0, ring: 0, leaves: 1, open: 19.5, light: 0.8, mark: 1 }, frame: [-180, -178, 360, 356], tall: [-118, -178, 292, 356] },
    { say: "Swing the blade on that pin and its curved edge cuts into the light.", at: "r", set: { pitch: 84, cover: 0, ring: 0, leaves: 1, open: 5, light: 0.9, mark: 1 } },
    { say: "Twelve blades, spaced evenly, each lying on top of the one before. What they leave uncovered is the hole.", at: "r", set: { pitch: 84, cover: 0, ring: 0, open: 5, light: 1 } },
    { say: "A second pin on each blade sits in a slot in the ring. Turn the ring and all twelve swing by the same amount, so the hole stays in the middle.", at: "r", set: { pitch: 84, cover: 0, open: 9, light: 1 }, frame: [72, -82, 160, 134], tall: [80, -128, 150, 214] },
    { say: "Look closely, and\nthe round hole\nhas twelve sides.", size: "l", at: "c", on: "light", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { pitch: 84, cover: 0, open: 5, light: 1 }, frame: [-50, -31.5, 100, 63], tall: [-27, -58, 54, 116] },
    { say: "Step back, and it passes for a circle. There are twelve edges and each one is curved, so the corners between them are too blunt to notice.", at: "r", set: { pitch: 62, open: 10, light: 1 }, frame: [-180, -165, 410, 325], tall: [-98, -180, 328, 360] },
  ],
  play: { say: "Push the lever and try to shut out all the light.", at: "l", set: { pitch: 62, cover: 0, open: 8, light: 1 }, frame: [-172, -160, 402, 318], tall: [-98, -180, 328, 360] },
  handles: [{ key: "open", min: 1.2, max: 15.6, label: "Opening, in millimeters", value: (s) => `The hole is ${s.open.toFixed(1)} millimeters wide and lets in ${s.open > 15.5 ? "all the light it can" : `${Math.max(1, Math.round((s.open / 15.6) ** 2 * 100))} percent of the light it does wide open`}`, from: 10, at: (s) => view(s).p(knob(s)) }],
  draw(g, s, env) { drawIris(g, s, env); },
  notes: {
    answer: "An iris is a ring of thin curved blades. Each turns on a fixed pin, and one ring swings all of them by the same amount at once, so the hole stays centered as it shrinks. With twelve curved edges around it, the hole has twelve sides but passes for a circle.",
    meet: [
      ["Camera lenses", "The f-number is the focal length divided by the width of this hole, as you see it through the front of the lens, so a bigger number means a smaller hole."],
      ["Microscopes", "A small lever under the stage opens and closes one to control contrast."],
      ["Stage lights", "A sharp circle of light that shrinks to a dot is an iris closing."],
      ["Your eye", "The colored part does the same job with muscle instead of metal."],
    ],
    number: ["4×", "Open the hole to twice the width and four times as much light gets in, because the area grows with the square of the width."],
    wrong: ["The blades slide straight in toward the middle.", "They swing. Each one turns about a pin near the rim, and its curved edge sweeps across the opening."],
    about: { name: "Diaphragm (optics)", wiki: "https://en.wikipedia.org/wiki/Diaphragm_(optics)" }, see: ["optics/depth-of-field", "optics/pinhole-camera"],
  },
};
