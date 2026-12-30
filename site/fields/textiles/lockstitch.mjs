import { mod, phase, rad } from "../../engine/math.mjs";
import { CY, POINT, machine, see, turned } from "./_lockstitch.mjs";

const FROM = 3, TO = 9, START = 3.8, sewn = (n) => Math.min(TO - FROM, Math.floor(n + 1e-6) - FROM), half = (a) => mod(a + 180, 360) - 180;
/** The hook stands at the same place twice in every stitch, so the hand is followed by how far it turns, and not by where it is. At either end the hook waits, however many turns the hand goes on, and moves again once the hand has turned back by 15 degrees. */
let was = null, want = FROM; // where the hand was, in degrees, and the stitch it asks for
const grab = (s) => { was = null; want = s.n; }; // a hand that takes hold starts at the hook
function wind([px, py], s) {
  const yaw = rad(s.yaw), x = (px + 4 * Math.sin(yaw)) / Math.cos(yaw), a = (Math.atan2(-x, CY - py) * 180) / Math.PI, rest = 15 / 720; if (Math.abs(want - s.n) > 0.03) grab(s); // a key has moved it meanwhile
  want = Math.min(TO, Math.max(FROM, want + half(a - (was ?? turned(s.n))) / 720)); was = a; // turned() goes on evenly from stitch to stitch
  return want > TO - rest ? TO : want < FROM + rest ? FROM : want;
}

export default {
  ask: "How can a needle that only goes up and down sew a seam?",
  opening: { n: 1.8, yaw: 28, pull: 0 },
  frame: [-400, -122, 620, 470], tall: [-160, -90, 320, 440],
  title: { set: {}, frame: [-262, -84, 392, 412], tall: [-130, -84, 260, 410], room: [0.3, 0, 1, 1] },
  beats: [
    { say: "The needle goes down through the cloth and back up the same hole. On its own, its thread would follow it out.", set: { n: 2.33, yaw: 22 }, frame: [-140, -88, 268, 167.5], room: [0, 0, 1, 1], tall: [-62, -90, 130, 200], at: "bl" },
    { say: "As the needle starts back up, the cloth grips the thread. The slack opens into a small loop.", set: { n: 2.576, yaw: 52 }, frame: [-122, -5, 200, 125], room: [0, 0, 1, 1], tall: [-50, -20, 100, 160], at: "bl" },
    { say: "A steel hook swings past, catches the loop and pulls it wide.", set: { n: 2.69, yaw: 30 }, frame: [-262, -34, 400, 250], room: [0, 0, 1, 1], tall: [-120, -40, 200, 300], at: "l" },
    { say: "It carries the loop around the whole bobbin, the small spool that holds a second thread. One side passes in front, the other behind.", set: { n: 2.862, yaw: 26 }, frame: [-130, 90, 270, 235], tall: [-104, 26, 208, 316], at: "bl" },
    { say: "The hook turns around the bobbin's case. A steel finger keeps the case from turning with it. A small gap under the finger lets the thread slip through.", set: { n: 2.88, yaw: 58 }, frame: [-150, 10, 300, 330], tall: [-104, -6, 208, 340], at: "l" },
    { say: "By now the needle is out of the cloth. The machine pulls the slack up after it, and the loop closes around the red thread and draws it into the cloth.", set: { n: 2.988, yaw: 24 }, frame: [-138, -50, 206, 128.75], room: [0, 0, 1, 1], tall: [-55, -40, 110, 170], at: "bl" },
    { say: "The needle is up again. Its thread stays, hooked around the red one.", size: "l", set: { n: 3.12, yaw: 10 }, frame: [-150, -46, 200, 125], room: [0, 0, 1, 1], tall: [-112, -54, 140, 200], at: "bl" },
  ],
  play: { say: "Turn the hook the way the arrow points. Finish this stitch and sew five more. Each one takes two turns of this hook.", at: "r", set: { n: START, yaw: 28 }, frame: [-240, -122, 400, 470], tall: [-128, -84, 256, 410] },
  handles: [
    { key: "n", min: FROM, max: TO, fine: 120, label: "Stitches", grab, drag: wind, from: 8, value: (s) => { const u = s.n - Math.floor(s.n); return `${sewn(s.n)} of 6 stitches sewn. ${sewn(s.n) === TO - FROM ? "The seam is done" : u < 0.24 ? "The cloth moves along" : u < 0.5 ? "The needle goes down" : u < 0.59 ? "The needle starts up and a loop opens" : u < 0.89 ? "The hook carries the loop around the bobbin" : "The loop is pulled up into the cloth"}`; }, at: (s) => { const a = rad(turned(s.n - Math.floor(s.n))); return see([-Math.sin(a) * POINT, CY - Math.cos(a) * POINT, -4], rad(s.yaw)).slice(0, 2); } },
  ],
  draw(g, s, env) {
    machine(g, env.look, s); if (!env.hands || env.thumb) return;
    // the way to turn, until the reader has begun, and the count
    const yaw = rad(s.yaw), go = 1 - phase(Math.abs(s.n - START), 0.02, 0.14), at = (a, r) => see([-Math.sin(rad(a)) * r, CY - Math.cos(rad(a)) * r, -4], yaw).slice(0, 2), a0 = turned(s.n);
    if (go > 0) g.arrow(at(a0 + 38, 134), at(a0 + 52, 133), { stroke: env.look.edge, width: 2, head: 9, alpha: go }).line(Array.from({ length: 13 }, (_, i) => at(a0 + 12 + i * 2.4, 134)), { stroke: env.look.edge, width: 2, alpha: go });
    g.label(`${sewn(s.n)} of 6`, [0, CY + 160], { size: 17, bold: true, color: env.look.ink });
  },
  notes: {
    answer: "The needle never passes all the way through. Under the cloth, a turning hook catches a loop of its thread and swings it around the case of a small spool that holds a second thread. When the loop is pulled tight, the two threads are hooked around each other inside the cloth. That is one lockstitch, and the cloth moves along for the next.",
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
