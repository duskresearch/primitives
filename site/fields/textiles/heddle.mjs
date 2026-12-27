import { lerp, part, phase, smooth } from "../../engine/math.mjs";
import { grip, loom, stand, weave } from "./_heddle.mjs";

const LOW = [0.052, 0.058, 0.948, 0.845]; // on a phone, down to the words

export default {
  ask: "How can one move lift every other thread?",
  opening: { yaw: 22, pitch: 28, w: 0, needle: 0, cut: 0, free: 0, lift: 0 },
  frame: [-160, -285, 580, 410], tall: [-20, -270, 380, 420],
  title: { set: { w: 0.42 }, frame: [-120, -285, 520, 420], tall: [56, -304, 252, 440], room: [0.24, 0.06, 1, 1], tallRoom: [0.052, 0.058, 0.948, 0.81] },
  beats: [
    { say: "A needle takes the yarn over one thread and under the next, all the way across. Every thread is a separate move.", at: "bl", set: { yaw: 0, pitch: 90, needle: 1 }, frame: [62, -86, 230, 140], tall: [92, -104, 130, 190], room: [0, 0, 1, 1] },
    { say: "This bar is a heddle: a hole, then a slot, then a hole, then a slot. One thread runs through each, cut short here so you can see.", at: "l", set: { yaw: 16, pitch: 12, cut: 1, needle: 1 }, frame: [-75, -180, 250, 240], tall: [-20, -170, 130, 205] },
    { say: "Lift the bar and each hole carries its thread up. The slots slide past their threads, which are pulled tight and stay where they are.", at: "l", set: { yaw: 16, pitch: 12, cut: 1, w: 0.22 } },
    { say: "Seen from the side, with the threads whole, half are up and half are down. A clear gap runs between them.", at: "bl", set: { yaw: 84, pitch: 3, w: 0.22 }, frame: [-280, -150, 152, 194], tall: [-166, -152, 124, 216], tallRoom: LOW },
    { say: "The yarn flies through the gap in one throw.", at: "r", size: "l", set: { yaw: 24, pitch: 42, w: 0.46 }, frame: [40, -195, 372, 290], tall: [134, -212, 180, 343], tallRoom: LOW },
    { say: "It went under every red thread and over every white one. The bar is also a comb: pull it forward, and it pushes the new row tight against the last.", at: "r", set: { yaw: 14, pitch: 56, w: 0.83 }, frame: [150, -120, 250, 190], tall: [150, -192, 180, 343], tallRoom: LOW },
    { say: "Now push the bar down. The holes carry the red threads below the white ones, so the next throw does the opposite of the last.", at: "l", set: { yaw: -30, pitch: 24, w: 1.42 }, frame: [-132, -140, 420, 290], tall: [92, -174, 190, 362], tallRoom: LOW },
    { say: "Up for one row, down for the next. Holes move their threads and slots don't, so one bar sorts the whole width at once.", at: "r", set: { yaw: 0, pitch: 62, w: 3.42 }, frame: [-75, -390, 470, 540], tall: [0, -417, 320, 562], tallRoom: LOW },
  ],
  play: { say: "Find the one height of the bar where the gap closes and no yarn can pass. Then weave two rows.", at: "l", set: { yaw: -22, pitch: 28, w: 4, free: 1, lift: 0.6 }, frame: [-122, -230, 540, 410], tall: [-4, -274, 292, 512], tallRoom: [0.052, 0.058, 0.948, 0.795] },
  thumb: 0, strip: [1, 3, 5, 8],
  handles: [{ key: "lift", min: -1, max: 1, label: "Height of the bar", from: 9, keeps: true, value: (s) => (Math.abs(s.lift) < 0.08 ? "The bar is level. All the threads lie together, and there is no gap" : `The ${s.lift > 0 ? "red" : "white"} threads are on top, and the gap is ${Math.round(Math.abs(s.lift) * 100)} percent open`), at: (s, env) => grip(stand(s, env), now(s, env)), drag: (p, s, env) => { const m = now(s, env), v = stand(s, env), a = grip(v, { ...m, lift: -1 }), b = grip(v, { ...m, lift: 1 }); return -1 + (2 * (p[1] - a[1])) / (b[1] - a[1]); } }],
  buttons: [{ name: "row", label: "Weave two rows", from: 9, lasts: 4.6, says: "Two new rows are in the cloth. The red threads were on top for the first and the white ones for the second" }],
  draw(g, s, env) { loom(g, env.look, stand(s, env), now(s, env), env); },
  notes: {
    answer: "This heddle is a bar with holes and slots, and one lengthwise thread runs through each. When the bar goes up, the holes carry their threads up while the slots slide past theirs. That opens a gap across the whole width, and the yarn goes through in one throw.",
    meet: [
      ["A small loom from a craft shop", "The wooden comb across the middle is a heddle like this one, a hole and a slot in turn. The same comb packs each row down."],
      ["Belts and ribbons", "Narrow bands have long been woven with a heddle no bigger than a hand. One end of the threads is tied to a post and the other to the weaver's waist."],
      ["Bigger looms", "Here every thread has its own heddle, a cord or a wire with an eye in the middle. They hang in rows on frames, and each frame lifts its whole set at once."],
    ],
    number: ["300", "threads or more run the length of a handwoven tea towel. A needle would have to go over or under each one, on every row. This bar raises half of them in one move."],
    about: { name: "Heddle", wiki: "https://en.wikipedia.org/wiki/Heddle" }, see: ["textiles/plain-weave", "textiles/twill", "mechanics/cam"],
  },
};
/** Where everything is now. In the story it follows w. At the end the bar passes into the reader's hands, and the button weaves two more rows, which leaves everything as it was. */
function now(s, env) {
  const T = 4.6, since = env?.since?.row ?? Infinity, t = env?.still && since < Infinity ? 1.25 : since, m = weave(s.w), lift = lerp(m.lift, s.lift, smooth(part(s.free, 0.5, 1)));
  if (t >= T) return { ...m, lift };
  const n = weave(s.w + (2 * t) / T);
  return { ...n, lift: lerp(lift, n.lift, phase(t, 0, 0.35) - phase(t, T - 0.45, T)) };
}
