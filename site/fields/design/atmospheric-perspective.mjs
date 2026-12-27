import { around, camera, gap, hero, theater, through } from "./_atmospheric-perspective.mjs";

// The corners of the toy, for framing it from any side.
const box = (half, D, top, y0 = -60) => [[-half, y0, 0], [half, y0, 0], [half, 4 * D + 60, 0], [-half, 4 * D + 60, 0], [-half, 4 * D, top], [half, 0, top]];
const toy = { yaw: 56, pitch: 20, stage: 1 };

export default {
  ask: "Why do far hills turn pale and blue?",
  opening: { yaw: 0, pitch: 0, stage: 0, up: 0, air: 1, far: 0, rays: 0, hit: 0, sun: 0, blue: 0, km: 0 },
  frame: [-640, -820, 1280, 800], tall: [-205, -800, 410, 760],
  title: { set: {}, frame: [-640, -850, 1280, 800], tall: [-210, -830, 420, 740], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.17, 1, 1] },
  beats: [
    { say: "The nearest hill is dark green. Each hill behind it is paler than the last, and bluer.", at: "tl", room: [0, 0, 1, 1], set: {}, frame: [-575, -582, 740, 462], tall: [-165, -640, 330, 560] },
    { say: "Here is the same view as a toy theater, seen from the side. Between one hill and the next hangs a sheet of air.", at: "l", room: null, set: { ...toy }, frame: around(56, 20, box(430, 150, 570), [0, 0, 0, 10]), tall: around(56, 20, box(250, 118, 700), [-16, 46, -16, 0]) },
    { say: "Lift the air away, and all five hills are the same green.", size: "l", at: "l", set: { ...toy, yaw: 34, pitch: 16, up: 4 }, frame: around(34, 16, box(430, 150, 500), [0, 0, 0, 10]), tall: around(34, 16, box(250, 118, 640), [-16, 46, -16, 0]) },
    { say: "Lower one sheet, and the red behind it turns softer and cooler. The sheet stands for ten kilometers of clear air.", at: "tl", room: [0, 0, 1, 1], set: { ...toy, yaw: -12, pitch: 5, up: 3.372 }, frame: [-196, -684, 396, 248], tall: [-206, -690, 200, 270] },
    { say: "Ten threads of green light leave the far hill. The air knocks three of them aside.", at: "r", room: null, set: { ...toy, yaw: 82, pitch: 4, rays: 1, hit: 1 }, frame: around(82, 4, [[446, 487, 338], [446, 612, 420]]), tall: around(82, 4, [[266, 372, 322], [266, 486, 440]]) },
    { say: "Sunlight hits the same air. Blue light bounces off air far more easily than red, so blue fills the gaps.", at: "r", room: null, set: { ...toy, yaw: 80, pitch: 5, rays: 1, hit: 1, sun: 1, blue: 1 }, frame: around(80, 5, [[446, 470, 330], [446, 612, 440]]), tall: around(80, 5, [[266, 372, 330], [266, 482, 470]]) },
    { say: "Every sheet does the same again. Light from the near hill arrives all green. Light from the far hill has crossed four sheets, and most of it is blue.", at: "bl", set: { ...toy, yaw: 74, pitch: 9, rays: 1, blue: 1, km: 1 }, frame: around(74, 9, box(430, 150, 500, -330), [0, 0, 0, 104]), tall: around(74, 9, box(250, 118, 640, -130), [0, 0, 0, 10]) },
    { say: "Take all the air out, and near and far run together. You can tell them apart because every extra kilometer of air takes away a little green and adds a little blue.", at: "tl", room: [0, 0, 1, 1], set: { air: 0, rays: 1, blue: 1 }, frame: [-590, -800, 1180, 738], tall: [-185, -740, 370, 660] },
  ],
  play: { say: "Send the big balloon into the distance and try to make it vanish. The right air helps.", at: "tl", room: [0, 0, 1, 1], set: { rays: 1, blue: 1, far: 0.35, air: 1 }, frame: [-640, -850, 1280, 800], tall: [-205, -724, 410, 740] },
  handles: [{ key: "far", min: 0, max: 4.6, label: "Distance of the balloon, in tens of kilometers", from: 9, keeps: true, value: (s) => { const p = Math.round(through(s.air, s.far) * 100); return `The balloon is ${Math.round(s.far * 10) || "less than one"} ${s.far < 0.05 ? "kilometer" : "kilometers"} away, and ${p > 99 ? "all" : p < 1 ? "none" : `${p} percent`} of its own red gets through`; }, at: (s, env) => { const [x, z] = hero(s.far, !!env.tall); return camera(s.yaw, s.pitch)(x, s.far * gap(!!env.tall) + 12, z); } }],
  choices: true, buttons: [
    { name: "none", label: "Take the air away", from: 9, lasts: 1.2, says: "All the hills are the same dark green, and all the balloons are the same red", set: { air: 0 } },
    { name: "clear", label: "Clear day", from: 9, lasts: 1.2, says: "Each hill is paler and bluer than the one in front of it", set: { air: 1 } },
    { name: "mist", label: "Misty day", from: 9, lasts: 1.2, says: "The far hills fade to white and are almost gone", set: { air: 3 } },
  ],
  strip: [0, 3, 4, 7],
  draw(g, s, env) { theater(g, s, env); },
  notes: {
    answer: "Sunlit air lies between you and the hill. It takes away some of the hill's green light and sends you sunlight instead, mostly blue, because air scatters blue light far more than red. The farther the hill, the more air lies in front of it, so it fades toward the color of the sky. Painters call this atmospheric perspective.",
    meet: [
      ["The Blue Ridge Mountains", "They are covered in green trees. The blue in their name is the haze in front of them, and vapors from the trees help to make it."],
      ["Renaissance painting", "Leonardo da Vinci told painters to make a building bluer the farther away it stands. The hills behind the Mona Lisa follow his rule."],
      ["The Moon", "There is no air there, so far mountains look as sharp and dark as near rocks. Apollo astronauts found it hard to judge how far away things were."],
      ["Misty mornings", "Drops of mist are much larger than air molecules and scatter every color alike, so mist fades hills to white instead of blue."],
    ],
    number: ["296 km", "About how far away a dark hill could still show by day, through perfectly clean air at sea level. Beyond that, the sunlit air hides it."],
    about: { name: "Aerial perspective", wiki: "https://en.wikipedia.org/wiki/Aerial_perspective" }, see: ["weather/blue-sky", "design/vanishing-point", "astronomy/parallax"],
  },
};
