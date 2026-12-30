import { clamp, lerp, phase } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { breath, diaphragm, figure, armAt } from "./parts.mjs";
import { bellows, BX, foam, front, gripAt, sea, throat } from "./_lungs.mjs";

const POSE = armAt({ upper: 74, fore: 86 });
const NEAR = -290, BP = BX + NEAR, beside = (env) => (env?.tall ? NEAR : 0); // on a phone the bellows stands closer to the chest
const openOf = (s, env) => lerp(s.open, breath(env.t ?? 0), s.auto);

export default {
  ask: "Your lungs have no muscles to breathe with. So what fills them?",
  live: true, still: 1.1,
  opening: { open: 0, plug: 0, auto: 0, cut: 0, air: 0, body: 0, wall: 0, quiet: 0, low: 0, ghost: 0, away: 0, aside: 0 },
  frame: [-540, -640, 1080, 1000], tall: [-500, -700, 1000, 1080],
  title: { set: { auto: 1 }, frame: [-480, -590, 960, 950], tall: [-440, -740, 880, 1080], room: [0.37, 0, 0.99, 0.9] },
  beats: [
    { say: "Air goes down one stiff pipe. The pipe splits in two, each branch splits again, and so on, about 23 times in a row.", at: "r", set: {}, frame: [-170, -540, 640, 640], tall: [-60, -470, 520, 620] },
    { say: "At the tips are bubbles, around 480 million of them. A lung is less like a bag and more like a sponge full of air. The real bubbles are too small to see.", at: "l", set: { cut: 1 }, frame: [-480, -170, 300, 300], tall: [-478, -190, 300, 380] },
    { say: "Air is a crowd of tiny bits, always jostling and pushing. Drawn huge here, they're packed as tightly inside you as outside, so as many wander out as in.", at: "l", set: { cut: 1, body: 1, wall: 1, air: 1, quiet: -1, aside: 1 }, frame: [-640, -1480, 1420, 1960], tall: [-620, -1480, 1240, 1980] },
    { say: "Here is a bellows with its only hole plugged. Pull it open and the bits inside have more room, so they're thinly packed and push less.", at: "r", set: { cut: 1, body: 1, wall: 1, air: 1, quiet: 1, open: 1, plug: 1, away: 1 }, frame: [BX - 400, -880, 800, 1500], tall: [BP - 370, -960, 740, 1500] },
    { say: "Pull the plug. The packed crowd outside pushes harder than the thin one inside, so air pours in until they match.", at: "l", set: { cut: 1, body: 1, wall: 1, air: 1, quiet: -1, open: 1, away: 1 }, frame: [BX - 250, -1000, 600, 850], tall: [BP - 260, -1060, 520, 900] },
    { say: "Your chest is a bellows too.", at: "bl", size: "l", set: { cut: 1, body: 1, wall: 1, air: 1, auto: 1, low: 1 }, frame: [-540, -780, 2160, 1300], tall: [-60, -1500, 1400, 2250] },
    { say: "Muscles swing the ribs up and out and pull the floor down. Now there's more room inside, and the crowd outside pushes a breath in.", at: "l", set: { cut: 1, body: 1, wall: 1, air: 1, auto: 1, ghost: 1, quiet: -1, aside: 1 }, frame: [-520, -800, 1040, 1270], tall: [-500, -1010, 1000, 1500] },
    { say: "The lungs come along because they cling to the wall of the chest, with a film of water in between. Two wet panes of glass stick together the same way.", at: "r", set: { cut: 1, body: 1, wall: 1, air: 1, auto: 1, quiet: 1.45, aside: 1 }, frame: [310, -120, 230, 250], tall: [330, -130, 220, 290] },
    { say: "Let the muscles rest, and the lungs shrink back like stretched rubber and squeeze the breath out. Make room again, and the air outside pushes in the next one.", at: "l", set: { cut: 1, body: 1, wall: 1, air: 1, auto: 1, quiet: -1, aside: 1 }, frame: [-520, -1430, 1040, 1780], tall: [-520, -1500, 1040, 1960] },
  ],
  play: { say: "Pull the bellows open and the chest fills with it. Then plug them both, and try to get a breath in.", at: "bl", set: { cut: 1, body: 1, wall: 1, air: 1, open: 0.55, quiet: 0, low: 1, auto: 0, ghost: 0, away: 0, aside: 0 }, frame: [-560, -1010, 2220, 1700], tall: [-60, -1450, 1420, 2200] },
  handles: [{ key: "open", min: 0, max: 1, label: "How far the bellows is open", from: 10, keeps: true, at: (s, env) => { const p = gripAt(openOf(s, env ?? {})); return [p[0] + beside(env), p[1]]; }, value: (s) => `The bellows is ${Math.round(100 * s.open)} percent open. ${s.plug > 0.5 ? "It is plugged, and the air inside stays thin" : "The chest has taken in the same share of a breath"}` }],
  buttons: [
    { name: "hold", label: "Plug them both", from: 10, lasts: 1.2, set: { plug: 1, open: 0 } },
    { name: "free", label: "Unplug", from: 10, lasts: 1.6, set: { plug: 0 } },
  ],
  thumb: 0, strip: [0, 3, 4, 6],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, open = openOf(s, env), extra = open * phase(1 - s.plug, 0.3, 1), o = { t, fill: open, extra, air: s.air, wall: s.wall, ghost: s.ghost * phase(open, 0.05, 0.3) };
    sea(g, look, env, { t, quiet: s.quiet, low: s.low, alpha: s.air });
    const shift = -1300 * s.away, here = { ...env, view: [env.view[0] - shift, env.view[1], env.view[2] - shift, env.view[3]] };
    g.with({ at: [shift, 0] }, () => body(g, s, here, o, open));
    const dx = beside(env) + (env.tall ? 170 : 1100) * s.aside; if (s.air > 0.01) g.with({ at: [dx, 0] }, () => bellows(g, look, { ...env, view: [env.view[0] - dx, env.view[1], env.view[2] - dx, env.view[3]] }, { t, open, extra, plug: s.plug }));
  },
  notes: {
    answer: "Lungs can't pull air in, because they have no muscles to breathe with. Muscles around them make the chest bigger, and the lungs stretch along because they cling to its walls. The air inside thins out and pushes less, so the air outside pushes its way in until the two match.",
    meet: [
      ["A drinking straw", "Your cheeks make room, and the air pressing on the drink pushes it up the straw."],
      ["A collapsed lung", "If air leaks in between the lung and the chest wall, the two let go of each other and the lung shrinks away from the wall."],
      ["The top of Everest", "The crowd up there pushes about a third as hard, so the same deep breath brings in about a third of the oxygen."],
      ["An accordion", "Pull the ends apart and air is pushed in past the reeds. Squeeze, and it goes back out past others."],
    ],
    number: ["0.1%", "How much lower the pressure in your lungs falls during a quiet breath in. So small a difference moves half a liter of air."],
    wrong: ["The air you breathe in blows your chest up like a balloon.", "The chest gets bigger first. The air comes in because of the extra room."],
    about: { name: "Lung", wiki: "https://en.wikipedia.org/wiki/Lung" }, see: ["body/diaphragm", "weather/pressure", "water/lift-pump", "plants/branching"],
  },
};

function body(g, s, env, o, open) {
  const { look } = env, [x0] = env.view;
  if (s.body > 0.01) g.with({ scale: [1 + 0.03 * open, 1] }, () => figure(g, look, { pose: POSE, color: mix(look.ground, look.body, s.body) }));
  if (s.body > 0.01 && env.view[3] > 880) { const c = mix(look.ground, look.body, s.body), hip = [[520, 820], [542, 851], [577, 884], [602, 924], [612, 1000], [604, 1250], [570, 1700], [520, 3000]].map(([x, y]) => [x * (1 + 0.03 * open), y]); g.poly([...hip, ...hip.map(([x, y]) => [-x, y]).reverse()], { fill: c }).line(hip.slice(3), { stroke: shade(c, 0.3), width: 1 }); }
  if (s.body > 0.01 && s.wall > 0.01) { throat(g, look, env, clamp(s.plug)); g.with({ at: [0, 900 * (1 - s.wall)] }, () => diaphragm(g, look, { fill: open })); }
  if (x0 > 560) return;
  if (s.cut > 0) foam(g, look, env, o);
  if (s.cut < 1) front(g, look, { fill: open, k: s.cut });
}
