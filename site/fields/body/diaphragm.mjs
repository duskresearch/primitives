import { lerp, phase } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { breath } from "./parts.mjs";
import { chest, surface } from "./_diaphragm.mjs";

// a hiccup: the muscle jerks down, is stopped short, and lets go
const hic = (t) => phase(t, 0, 0.1) * (1 - phase(t, 0.2, 0.85));
const fillOf = (s, env) => lerp(s.pull, 0.62 * breath(env?.t ?? 0), s.auto) + 0.9 * hic(env?.since?.hiccup ?? Infinity);
const TOP = [0.5, Math.PI], rest = surface(0)(...TOP)[2];

export default {
  ask: "A muscle can only pull. How does this one make your chest bigger?",
  live: true, still: 0.5,
  opening: { yaw: -26, pitch: 30, pull: 0, auto: 0, cage: 0, cut: 0, lung: 0, room: 0, hold: 0, torso: 0 },
  frame: [-560, -470, 1120, 1080], tall: [-520, -590, 1040, 1230],
  title: { set: { auto: 1, yaw: -22, pitch: 40 }, frame: [-470, -20, 940, 620], tall: [-225, -300, 770, 880], room: [0.22, 0.1, 1.0, 0.8] },
  beats: [
    { say: "A sheet of muscle closes off the bottom of your chest. When you're between breaths, it bulges up inside the ribs like a dome.", at: "l", set: { yaw: 24, pitch: 14, cage: 1 } },
    { say: "Its edge is tied down all the way around, to the ribs, the breastbone and the spine. Here the ribs are held still, so that edge stays put.", at: "r", set: { yaw: -38, pitch: 12, cage: 1, hold: 1 }, frame: [-20, 130, 470, 420], tall: [20, -30, 440, 640] },
    { say: "From above, every fiber runs in from the edge to a tough white patch in the middle. No bone holds the patch, so it's free to move. The holes let a big vein and the food pipe through.", at: "l", set: { yaw: 0, pitch: 82 }, frame: [-512, -235, 610, 540], tall: [-250, -400, 480, 760] },
    { say: "Sliced in half, it's an arch held at both ends.", at: "bl", set: { yaw: 0, pitch: 9, cage: 1, cut: 1 }, frame: [-690, -60, 1240, 640], tall: [-500, -560, 1000, 1130] },
    { say: "The fibers shorten. The ends stay where they are. A shorter arch has to be a lower one.", size: "l", at: "r", set: { yaw: 0, pitch: 9, cage: 1, cut: 4.6, pull: 1, room: 1 }, frame: [10, 40, 505, 510], room: [0, 0, 0.575, 1], tall: [30, -130, 500, 710] },
    { say: "The lungs rest on top. When the arch drops they stretch down after it, and air runs in through the windpipe to fill the new room.", at: "l", set: { yaw: 0, pitch: 7, cage: 1, cut: 4.6, lung: 1, auto: 1, room: 1 }, frame: [-540, -620, 1080, 1150], tall: [-520, -700, 1040, 1270] },
    { say: "Underneath, the liver, stomach and gut get pushed down. They can't be squeezed any smaller, so they bulge forward. That's why your belly swells when you breathe in.", at: "r", set: { yaw: 90, pitch: 5, cage: 1, cut: 4.6, lung: 1, pull: 1, room: 1, torso: 1 }, frame: [-400, 110, 860, 900], tall: [-420, -190, 860, 1080] },
    { say: "Then the muscle lets go. The stretched lungs draw it up and the belly pushes from below. The dome stands high again, ready to shorten, drop and make room.", at: "l", set: { yaw: 90, pitch: 5, cage: 1, cut: 4.6, lung: 1, torso: 1 }, frame: [-420, -330, 860, 1010], tall: [-420, -540, 840, 1180] },
  ],
  play: { say: "Pull the dome down to draw in a deep breath. Push it up past the dashed line to cough. Then set off a hiccup.", at: "l", set: { yaw: 0, pitch: 9, cage: 1, cut: 4.6, lung: 1, room: 1, torso: 1, pull: 0.6 }, frame: [-540, -330, 1080, 900], tall: [-520, -700, 1040, 1270] },
  handles: [{ key: "pull", min: -0.35, max: 1.1, label: "How far the dome is pulled down", from: 9, value: (s, env) => { const cm = (rest - surface(fillOf(s, env))(...TOP)[2]) / 30; return Math.abs(cm) < 0.15 ? "The dome is where it rests between breaths" : `The dome is ${Math.abs(cm).toFixed(1)} centimeters ${cm > 0 ? "lower than between breaths, and air has come in" : "higher than between breaths, and air is pushed out"}`; }, at: (s, env) => space({ look: { ink: "#000", edge: "#000" } }, s).p(surface(fillOf(s, env))(...TOP)) }],
  buttons: [{ name: "hiccup", label: "Hiccup", from: 9, lasts: 0.95, says: "The dome jerks down, and a gulp of air is cut short" }],
  thumb: 0, strip: [0, 3, 5, 7],
  draw(g, s, env) { chest(g, env.look, s, fillOf(s, env), env); },
  notes: {
    answer: "The diaphragm is a dome of muscle under the lungs, tied to the ribs, breastbone and spine around its edge. When its fibers shorten, the dome comes down, and the lower ribs lift a little. The space above it grows, and air flows into the lungs to fill that space.",
    meet: [
      ["Hiccups", "The dome jerks down by itself. A moment later the vocal cords snap shut and cut the breath short, and that makes the sound."],
      ["Your heart", "It sits on the tendon in the middle and is joined to it, so it rides down a little every time you breathe in."],
      ["Singers", "A long note is a slow breath out. They keep the dome from rising too fast."],
      ["Other animals", "Dogs, whales and bats all have one. Birds don't. They pump air by rocking the breastbone."],
    ],
    number: ["20,000", "About how many times it pulls in one day, at 14 breaths a minute, awake or asleep."],
    wrong: ["The belly swells because the air goes into it.", "Air goes only as far as the lungs. The belly swells because the diaphragm pushes down on what's inside it."],
    about: { name: "Thoracic diaphragm", wiki: "https://en.wikipedia.org/wiki/Thoracic_diaphragm" }, see: ["weather/pressure", "body/lungs", "body/opposing-muscles"],
  },
};
