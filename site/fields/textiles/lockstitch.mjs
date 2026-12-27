import { rad } from "../../engine/math.mjs";
import { CY, POINT, machine, see, turned } from "./_lockstitch.mjs";

export default {
  ask: "How can a needle that only goes up and down sew a seam?",
  opening: { n: 1.8, yaw: 28, pull: 0 },
  frame: [-400, -122, 620, 470], tall: [-160, -90, 320, 440],
  title: { set: {}, frame: [-262, -84, 392, 412], tall: [-130, -84, 260, 410], room: [0.3, 0, 1, 1] },
  beats: [
    { say: "The needle goes down through the cloth and back up the same hole. On its own, its thread would follow it out.", set: { n: 2.33, yaw: 22 }, frame: [-140, -88, 268, 167.5], room: [0, 0, 1, 1], tall: [-62, -90, 130, 200], at: "bl" },
    { say: "As the needle starts up, the cloth grips the thread. The slack opens into a small loop.", set: { n: 2.576, yaw: 52 }, frame: [-122, -5, 200, 125], room: [0, 0, 1, 1], tall: [-50, -20, 100, 160], at: "bl" },
    { say: "A steel hook swings past, catches the loop and pulls it wide.", set: { n: 2.69, yaw: 30 }, frame: [-262, -34, 400, 250], room: [0, 0, 1, 1], tall: [-120, -40, 200, 300], at: "l" },
    { say: "It carries the loop around the whole bobbin, the small spool that holds a second thread. One side passes in front, the other behind.", set: { n: 2.862, yaw: 26 }, frame: [-130, 90, 270, 235], tall: [-104, 26, 208, 316], at: "bl" },
    { say: "The loop can pass because the bobbin is not fastened to anything. It sits loose inside the hook. The steel finger only keeps its case from turning.", set: { n: 2.88, yaw: 58 }, frame: [-150, 10, 300, 330], tall: [-104, -6, 208, 340], at: "l" },
    { say: "The machine pulls the slack back up. The loop closes around the red thread and draws it into the cloth.", set: { n: 2.988, yaw: 24 }, frame: [-138, -50, 206, 128.75], room: [0, 0, 1, 1], tall: [-55, -40, 110, 170], at: "bl" },
    { say: "The needle goes back up, but its thread stays, hooked around the red one.", size: "l", set: { n: 3.12, yaw: 10 }, frame: [-150, -46, 200, 125], room: [0, 0, 1, 1], tall: [-112, -54, 140, 200], at: "bl" },
  ],
  play: { say: "Finish this stitch and sew five more. Each one takes two turns of the hook.", at: "r", set: { n: 3.8, yaw: 28 }, frame: [-240, -122, 400, 470], tall: [-128, -84, 256, 410] },
  handles: [
    { key: "n", min: 3, max: 9, label: "Stitches", from: 8, value: (s) => { const u = s.n - Math.floor(s.n); return `${Math.floor(s.n) - 3} of 6 stitches sewn. ${u < 0.24 ? "The cloth moves along" : u < 0.5 ? "The needle goes down" : u < 0.59 ? "The needle starts up and a loop opens" : u < 0.89 ? "The hook carries the loop around the bobbin" : "The loop is pulled up into the cloth"}`; }, at: (s) => { const a = rad(turned(s.n - Math.floor(s.n))); return see([-Math.sin(a) * POINT, CY - Math.cos(a) * POINT, -4], rad(s.yaw)).slice(0, 2); } },
  ],
  draw(g, s, env) { machine(g, env.look, s); },
  notes: {
    answer: "The needle never passes all the way through. Under the cloth, a turning hook catches a loop of its thread and swings it around a small loose spool that holds a second thread. When the loop is pulled tight, the two threads are hooked around each other inside the cloth. That is one lockstitch, and the cloth moves along for the next.",
    meet: [
      ["Your shirt", "Look at the edge of the collar. The row of stitches looks the same on both sides, because one thread runs along the top and the other along the bottom."],
      ["A seat belt", "Its ends are sewn back and forth with thick thread in this same stitch. In a crash those rows of stitches have to hold many times the weight of a person."],
      ["A sail", "Wide zigzag rows of it join the panels. The zigzag can stretch a little when the wind pulls, so the thread doesn't snap."],
    ],
    number: ["1846", "The year Elias Howe patented a sewing machine that locks two threads together. The eye of its needle sat next to the point, as it still does in nearly every sewing machine."],
    wrong: ["The machine ties a knot in every hole.", "Nothing is tied. The two threads only hook around each other, and the cloth squeezes them so tightly that they stay. Cut one stitch and the ones beside it still hold."],
    about: { name: "Lockstitch", wiki: "https://en.wikipedia.org/wiki/Lockstitch" }, see: ["textiles/chain-stitch", "textiles/backstitch", "textiles/running-stitch"],
  },
};
