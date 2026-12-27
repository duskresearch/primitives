import { clamp, lerp, part, phase } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import { earth, force, near, person, shove } from "./parts.mjs";
import { AX, BAY, H, LAND, PIER, V, WALL, bay, aisle, depthAt, field, flyLine, flyer, glassWall, half, leakLine, leaves, pier, pierLine, pt, rafters, roofLine, tons, vault, vaultLine, wallLine, yardOf } from "./_flying-buttress.mjs";

const WIDE = 320, HOLD = 0.85; // the pier as built, and how far a weak pier gets before the picture stops
/** Seconds the half arch has been gone. Putting it back runs the fall in reverse. */
const goneFor = ({ out = Infinity, back = Infinity }) => (!Number.isFinite(out) ? 0 : back < out ? Math.min(out - back, 5) * (1 - part(back, 0, 1.2)) : out);
/** The pier in words: how wide it is, where the push lands, and whether it holds. The drawing starts to tip at the same 26 cm. */
const stands = (wide) => { const out = Math.round(pierLine(wide).out), at = `The pier is ${Math.round(wide)} cm wide. The push lands ${Math.abs(out)} cm`; return out < -26 ? `${at} inside its outer face, and the wall stands.` : out < 0 ? `${at} inside its outer face, and the pier starts to tip.` : out < 2 ? `The pier is ${Math.round(wide)} cm wide. The push lands right at its outer face, and the pier tips.` : `${at} beyond its outer face, and the pier and the wall tip.`; };

export default {
  ask: "Why do old cathedrals have half arches standing outside their walls?",
  live: true, still: 0.6,
  // red: how far the push has got through each part. leak: the same line with nothing to catch it. fall: seconds since the wall let go
  opening: { roof: 0, parts: 0, leak: 0, fall: 0, pier: 0, fly: 0, across: 0, down: 0, rows: 0, swing: 0, wide: WIDE, aisle: 0, who: 0, veil: 0 },
  frame: [-640, -2060, 1280, 2120], tall: [-620, -2060, 1240, 2120],
  title: { set: { roof: 1, pier: 1, fly: 1, across: 1, down: 1, rows: 1, swing: 0.55, aisle: 1, veil: 1 }, frame: [-1000, -2080, 2610, 1631], tall: [330, -1960, 1100, 1420], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.66] },
  beats: [
    { say: "This church has a ceiling of stone. It is an arch, and the stones lean on each other all the way up. An arch never stops pushing outward at its feet.", at: "l", room: [0.3, 0.02, 1, 1], set: { roof: 1, who: 1 } },
    { say: "The push lands high up on a tall, thin wall. Most of it points down, which a wall can take. Some of it points sideways.", at: "r", set: { roof: 1, parts: 1 }, frame: [300, -1590, 480, 640], tall: [330, -1560, 400, 620] },
    { say: "Follow it down with nothing outside to help. The sideways part carries the line out through the face of the wall, where there is no stone to hold it.", at: "l", set: { roof: 1, leak: 1, veil: 1 }, frame: [330, -1400, 620, 900], tall: [300, -1420, 520, 900] },
    { say: "So the wall tips, and the ceiling comes down.", at: "r", size: "l", room: [-0.07, 0.02, 0.43, 1], set: { fall: 1.62 }, frame: [-480, -2060, 1240, 2120], tall: [-730, -2010, 1460, 2070] },
    { say: "The builders set a heavy pier outside, and leaned half an arch from the pier to the wall. This is a flying buttress.", at: "r", set: { roof: 1, pier: 1, fly: 1, aisle: 1, who: 2 }, frame: [380, -1690, 1120, 1740], tall: [430, -1680, 1010, 1730] },
    { say: "It meets the push where it lands and takes the sideways part across, high over the heads of the people below.", at: "br", set: { roof: 1, pier: 1, fly: 1, aisle: 1, across: 1, who: 2 }, frame: [480, -1440, 640, 560], tall: [500, -1470, 620, 760] },
    { say: "Every block of the pier adds its weight, and weight points down. The line bends toward the ground and lands inside the pier.", at: "l", set: { roof: 1, pier: 1, fly: 1, aisle: 1, across: 1, down: 1, veil: 1 }, frame: [860, -1240, 700, 1300], tall: [920, -1320, 620, 1370] },
    { say: "The half arches outside take the push, so the wall has little left to resist. The builders left out most of its stone and filled the gaps with glass.", at: "br", set: { roof: 1, pier: 1, fly: 1, aisle: 1, across: 1, down: 1, rows: 1, swing: 1 }, frame: [440, -2060, 2000, 1290], tall: [500, -2020, 1060, 1560] },
  ],
  play: { say: "Push in the outer face of the pier and find the thinnest one that still holds. Or take the half arch away.", at: "l", room: [0.335, 0.02, 0.835, 0.93], set: { roof: 1, pier: 1, fly: 1, aisle: 1, across: 1, down: 1, rows: 0, swing: 0 }, frame: [-690, -1990, 2090, 2080], tall: [330, -1960, 1130, 2020] },
  buttons: [{ name: "out", label: "Take the half arch away", from: 9, lasts: 5, says: "The wall tips outward and the ceiling comes down" }, { name: "back", label: "Put it back", from: 9, lasts: 1.2, says: "The half arch is back, and the wall stands" }],
  handles: [{ key: "wide", min: 130, max: 360, label: "Width of the pier, in centimeters", from: 9, value: (s) => stands(s.wide), at: (s) => [PIER + s.wide, -430], drag: (p) => p[0] - PIER }],
  thumb: 6, strip: [1, 4, 6, 8],
  draw(g, s, env) {
    const { look, t } = env, see = (...b) => near(env, ...b), D = depthAt(s.swing), gone = goneFor(env.since), taken = phase(gone, 0, 0.6), alone = Math.max(s.fall, Math.max(0, gone - 0.45));
    const path = pierLine(s.wide), weak = phase(path.out, -26, 30) * HOLD * part(s.down, 0.98, 1), T = Math.max(alone, weak), fly = s.fly * (1 - taken), give = weak * 0.022, held = 1 - part(alone, 0, 0.05);
    // the ground, and the bays behind, palest farthest away
    earth(g, look, [[-6000, 0], [9000, 0]], 330, { grass: false, fade: 1 });
    field(g, look, D, Math.max(s.rows, s.swing));
    if (s.rows > 0) for (let k = 3; k >= 1; k--) g.with({ alpha: s.rows, at: [k * BAY * D[0], k * BAY * D[1]] }, () => { const fade = 0.34 + 0.13 * k; bay(g, look, D, s, fade, k); });
    if (s.swing > 0.02 || s.rows > 0) g.with({ alpha: Math.max(s.rows, s.swing) }, () => glassWall(g, look, D, WALL[1], 45, BAY, 0.12, 700));
    if (see(-1700, -2700, 1700, -1900)) rafters(g, look, lerp(0.72, 1, part(T, 0.1, 0.9)));
    if (s.who > 0 && see(-300, -200, 1000, 20)) { if (s.who < 1.5) person(g, look, [-90, 4], { step: 0.12 }); else person(g, look, [820, 4], { face: 1, step: 0.62, alpha: clamp(s.who * 2 - 2) }); }
    // the church, cut open across the middle
    if (see(-700, -1950, -300, 60)) half(g, look, D, -1, s.fall);
    aisle(g, look, D, 0, 0.26, s.aisle * (1 - phase(gone, 0.5, 1.3)), lerp(46, BAY, Math.max(s.rows, s.swing)));
    half(g, look, D, 1, T);
    vault(g, look, D, T, s.fall > 0);
    const w = yardOf(g, D);
    if (fly > 0 && s.fly > 0) g.with({ alpha: 1 - taken, at: [Math.sin(give) * 700, -taken * 130], rot: 0 }, () => { flyer(w, look, 0, { k: s.fly, seed: 60 }); w.done(); });
    if (s.pier > 0) g.with({ at: [PIER + s.wide, 0], rot: give * 1.4 }, () => g.with({ at: [-PIER - s.wide, 0] }, () => pier(w, look, 0, s.wide, { up: s.pier })));
    // the weight, on its way to the ground
    const F = (l, to, o = {}) => force(g, look, l.map(pt), { tons: tons(l), to, t, tip: false, ...o }), calm = held * (1 - 0.5 * part(weak, 0.5, 0.85)), mirror = (l) => l.map(([x, z, n]) => [-x, z, n]);
    if (s.roof > 0) {
      const down = part(s.roof, 0.55, 1), side = 1 - part(s.leak, 0, 0.08);
      for (const m of [(l) => mirror(l), (l) => l]) { const right = m(roofLine) === roofLine, a = right ? calm : 1 - part(s.fall, 0, 0.05), quiet = lerp(1, 0.3, s.across); if (!right && !see(-700, -2000, 0, 60)) continue; F(m(roofLine), down, { alpha: a * quiet * (1 - s.parts) }); F(m(vaultLine), part(s.roof, 0, 0.6), { alpha: a * calm }); F(m(wallLine), down, { alpha: a * (right ? side : 1) * (1 - s.parts) * quiet }); }
    }
    if (s.leak > 0) { F(leakLine.slice(0, leaves + 20), s.leak * 0.999, { alpha: held, tip: true }); }
    if (s.parts > 0) { const a = s.parts; shove(g, look, [AX, -LAND], [0, 1], V * a, { k: 20 }); shove(g, look, [WALL[1] + 14, -LAND], [1, 0], H * a, { k: 20 }); g.label(`${Math.round(V)} tons`, [WALL[1] + 14, -LAND + V * 20 - 34], { anchor: "start", size: 16, bold: true, alpha: a }).label(`${Math.round(H)} tons`, [WALL[1] + 14, -LAND - 26], { anchor: "start", size: 16, bold: true, alpha: a }); }
    if (s.across > 0) F(flyLine, s.across, { alpha: (1 - taken) * calm });
    if (s.down > 0) F(path.line, s.down, { alpha: 1 - phase(gone, 0.1, 0.5) });
    // the far side of the church fades into the paper, to leave room for words. The ground runs on
    if (s.veil > 0) { const [x0, y0, , y1] = env.view, c = (a) => alpha(look.ground, a * s.veil), low = Math.min(y1 + 5, -1); if (low > y0) g.rect(x0 - 5, y0 - 5, -60 - x0, low - y0 + 5, { fill: g.linear([-60, 0], [-440, 0], [[0, c(0)], [0.5, c(0.8)], [0.8, c(1)]]) }); }
  },
  notes: {
    answer: "They hold the walls in. A stone ceiling is an arch, and it pushes outward on the walls, high above the floor. A flying buttress is half an arch that meets this push and carries it across to a heavy pier outside. The pier's weight turns the push down into the ground.",
    meet: [
      ["Notre-Dame, Paris", "The long thin arches around the east end reach over the aisles in one leap and rest on piers at the edge of the building."],
      ["Leaning on a door", "To hold a door shut you plant your feet far back and lean. Your body is the half arch and the floor behind you is the pier."],
      ["Sagrada Família, Barcelona", "Antoni Gaudí called flying buttresses crutches. He tilted the columns inside to meet the push there, and needed none."],
      ["Washington National Cathedral", "Its flying buttresses do their old job in a building finished in 1990."],
    ],
    number: ["48 m", "The height of the stone ceiling at Beauvais in France, the tallest of any Gothic cathedral. Part of it fell in 1284, about twelve years after it was finished."],
    wrong: ["Flying buttresses hold the walls up.", "They hold the walls in. A wall can carry its own weight with ease. What a tall, thin wall can't take is a steady push from the side, high up."],
    about: { name: "Flying buttress", wiki: "https://en.wikipedia.org/wiki/Flying_buttress" }, see: ["architecture/arch", "architecture/barrel-vault", "mechanics/leverage"],
  },
};
