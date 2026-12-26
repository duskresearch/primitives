import { P, add, clamp, dist, easeOut, hash, lerp, part, phase, range, smooth, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { dot } from "./parts.mjs";
import { beads } from "./_beads.mjs";
import { ENGINES, bomber, mini, onPlane, vital } from "./_bomber.mjs";

// A hundred bombers fly out. Each takes three hits, scattered evenly over the plane. One hit in an engine or the cockpit brings it down.
const PLANES = 100, HITS = 3, SEED = 64, HOME = 44, r = 5.2;
const raids = new Map();
/** Every hit of one raid: { p: [x, y] on the plane, vital }. No two holes overlap, so all of them can be drawn on one plane. */
export function raid(seed) {
  if (raids.has(seed)) return raids.get(seed); if (raids.size > 30) raids.clear();
  const all = []; for (let i = 0; all.length < PLANES * HITS && i < 20000; i++) { const p = [-318 + 636 * hash(i, seed), -218 + 452 * hash(i, seed + 5000)]; if (all.every((h) => (h.p[0] - p[0]) ** 2 + (h.p[1] - p[1]) ** 2 > (2.05 * r) ** 2) && onPlane(p, r)) all.push({ p, vital: vital(p) }); }
  const planes = range(PLANES, (k) => all.slice(k * HITS, k * HITS + HITS)); raids.set(seed, planes); return planes;
}
/** The armor is a pair of sheets, one on each wing, centered at ax out from the body and ay along it. Its edge follows the sweep of the wing. */
const SHEET = [69, 51], covered = ([x, y], s) => { const u = SHEET[0] - Math.abs(Math.abs(x) - s.ax), v = SHEET[1] - Math.abs(y - s.ay - 0.23 * (Math.abs(x) - s.ax)); return s.armor > 0.5 && u > 5 && v > 5 && u + v > 14; };
/** Every press of the button flies a raid of its own. */
const seedOf = (env) => (env.hands && env.since?.again < 1e6 ? 100 + (Math.round((env.t - env.since.again) * 120) % 99991) : SEED);
const lost = (hits, s) => hits.some((h) => h.vital && !covered(h.p, s));

export default {
  ask: "A bomber comes home full of holes. Why add armor where the holes are not?",
  // level turns the planes nose up on a phone, so two of them fit one above the other. fatal pales every blue dot that did not bring a plane down
  opening: { pool: 1, field: 0, blue: 0, apart: 1, armor: 0, ax: 134, ay: -52, fleet: 0, level: 0, fatal: 0 },
  frame: [-335, -240, 670, 490], tall: [-250, -335, 500, 670],
  title: { set: {}, frame: [-330, -215, 600, 390], tall: [-230, -330, 440, 560] },
  beats: [
    { say: "A bomber comes home from a raid with three holes in it. Mark each one with a red dot.", at: "l", set: { pool: 0 }, frame: [-330, -232, 500, 452], tall: [-240, -330, 460, 640] },
    { say: "Now mark the holes from every bomber that came home, all on one drawing.", at: "r", set: {}, frame: [-335, -240, 670, 490], tall: [-240, -330, 460, 640] },
    { say: "The wings and the body are peppered. The engines are clean. It is tempting to put armor where the dots are thickest.", at: "tr", set: {}, frame: [82, -142, 330, 186], tall: [-60, 40, 190, 280] },
    { say: "Here is what the drawing leaves out. A hundred bombers flew out, and only 52 came home. Nobody could mark the holes in the others.", at: "l", set: { pool: 0, field: 1 }, frame: [-3260, -2560, 7150, 5200], tall: [-2210, -3680, 4910, 8300], tallRoom: [0.04, 0.075, 0.96, 0.84] },
    { say: "Suppose we could find them. Put their holes on a drawing of their own, in blue.", at: "tl", set: { blue: 1, level: 1 }, frame: [-120, -238, 940, 470], tall: [-326, -232, 652, 984], tallRoom: [0.03, 0.17, 0.97, 0.96] },
    { say: "Every lost bomber was hit in an engine or in the cockpit. One hit there was enough to bring it down.", at: "l", set: { blue: 1, level: 1, fatal: 1 }, frame: [560, -240, 280, 230], tall: [-206, 262, 250, 410], tallRoom: [0, 0.085, 1, 0.86] },
    { say: "The engines looked clean because no plane hit there came home.", size: "l", at: "r", room: [0.02, 0.08, 0.6, 0.96], set: { blue: 1, apart: 0 }, frame: [-335, -240, 670, 490], tall: [-240, -330, 480, 660] },
    { say: "Shells hit every part alike. A hit in an engine took the plane, and its dot went too. The clean parts are the ones to armor. A hit there leaves a dent now, and the plane comes home.", at: "bl", set: { armor: 1, apart: 0 }, frame: [-338, -186, 580, 236], tall: [-140, -330, 320, 520] },
  ],
  play: { say: "The same hundred bombers fly again. Slide the armor until more than 80 of them come home.", at: "r", set: { armor: 1, fleet: 1, blue: 1, apart: 0, ax: 226, ay: -30 }, frame: [-335, -240, 670, 670], tall: [-240, -330, 480, 860], tallRoom: [0.03, 0.075, 0.97, 0.765] },
  buttons: [{ name: "again", label: "Fly another raid", from: 9, lasts: 2.4 }],
  handles: [{ keys: ["ax", "ay"], ranges: [[68, 250], [-80, 160]], label: ["Armor, out along the wings", "Armor, nose to tail"], from: 9, keeps: true, value: (s, env) => `The armor covers ${2 * ENGINES.filter((x) => x > 0 && covered([x, x > 100 ? -84 : -104], s)).length} of 4 engines, and ${raid(seedOf(env)).filter((hits) => !lost(hits, s)).length} of 100 bombers come home`, at: (s, env) => turn([s.ax, s.ay], env.tall ? Math.PI / 2 : 0), drag: (p, s, env) => { const q = turn(p, env.tall ? -Math.PI / 2 : 0); return { ax: Math.abs(q[0]), ay: q[1] }; } }],
  thumb: 2, strip: [2, 4, 6, 8],
  draw(g, s, env) {
    const { look, tall, view, since } = env, rot = tall ? (Math.PI / 2) * (1 - s.level) : 0, again = env.hands && since.again < 1e6, planes = raid(seedOf(env));
    const PX = tall ? 484 : 700, PY = tall ? 844 : 520, slot = (k) => [((k % 10) - (HOME % 10)) * PX, (Math.floor(k / 10) - Math.floor(HOME / 10)) * PY], beside = tall ? [0, lerp(PY, 490, s.level) * s.apart] : [700 * s.apart, 0], next = HOME + (tall ? 10 : 1);
    const seen = ([x, y], w) => x > view[0] - w && x < view[2] + w && y > view[1] - w && y < view[3] + w;
    if (s.field > 0) g.with({ alpha: s.field }, () => planes.forEach((hits, k) => { const at = slot(k); if (k !== HOME && (k !== next || s.blue <= 0) && seen(at, 330)) g.with({ at, rot }, () => mini(g, look, { gone: lost(hits, s) })); }));
    // the lost planes' own drawing: a dashed outline
    if (s.blue > 0 && s.apart > 0.01 && seen(beside, 330)) g.with({ at: beside, rot, alpha: part(s.apart, 0, 0.25) * phase(s.blue, 0, 0.2) }, () => mini(g, look, { gone: true, parts: true }));
    if (seen([0, 0], 330)) g.with({ rot }, () => g.px > 2.6 ? mini(g, look) : bomber(g, look));
    // holes. Red ones belong to planes that came home, blue ones to planes that did not. Once the two drawings are laid together, the blue ones only fade
    const laid = s.apart < 0.001, red = [], blue = [], pale = [], dents = [], fly = (k, home, there, u) => { const own = add(slot(k), home), v = smooth(part(u, hash(k, 7) * 0.4, 0.6 + hash(k, 7) * 0.4)); return P(own, there, v); };
    planes.forEach((hits, k) => {
      const gone = lost(hits, s), late = again ? part(since.again, 0.25 + k * 0.016, 0.4 + k * 0.016) : 1; if (late <= 0) return;
      for (const h of hits) {
        const q = turn(h.p, rot);
        if (covered(h.p, s)) { dents.push([q, h.p]); continue; }
        if (gone) { if (s.blue > 0) (s.fatal > 0 && !h.vital ? pale : blue).push(fly(k, q, add(beside, q), laid ? 1 : s.blue)); } else if (k === HOME || s.pool > 0 || s.field > 0) red.push(k === HOME ? q : fly(k, q, q, s.pool));
      }
    });
    const size = Math.max(r, 2.5 * g.px), show = (list, color) => { const here = list.filter((p) => seen(p, 10)); if (here.length < 70 && r / g.px > 12) for (const p of here) dot(g, look, p, { r: size, color, shadow: 0.7 }); else beads(g, look, new Map([[color, here]]), size, { shadow: g.px < 1.5 ? 1 : 0 }); };
    if (blue.length) g.with({ alpha: laid ? s.blue : phase(s.blue, 0, 0.15) }, () => { show(pale, shade(look.blue, 0.74 * s.fatal)); show(blue, look.blue); }); show(red, look.red);
    if (s.armor > 0) armor(g, look, s, rot, dents);
    if (s.fleet > 0) fleet(g, look, s, planes, tall, again ? since.again : 9);
  },
  notes: {
    answer: "You only see the planes that came home. Shells hit every part about equally, so a part with no holes is a part whose planes never returned. The holes you can count mark the places a bomber can be hit and still fly. The clean places are the ones that need armor. Forgetting the ones you never get to see is called survivorship bias.",
    meet: [["Old buildings", "Houses from 1700 look solid because the flimsy ones fell down long ago. They were not all built better."], ["Success stories", "A founder who left school and got rich gives talks. The thousands who left school and did not get rich are not on stage."], ["Investment funds", "Funds that do badly get closed, so the average of the funds you can still buy looks better than the real average."]],
    number: ["8", "The memos Abraham Wald wrote at Columbia University in 1943 on how many hits a plane can take, worked out from the planes that returned. One of them compares the parts of the plane."],
    wrong: ["If something is missing from the data, it is not a problem.", "Ask how each thing got into the data. If failing keeps things out, the gap may be the most important part. The holes on this page are scattered evenly by a computer, and the engines still look safe."],
    about: { name: "Survivorship bias", wiki: "https://en.wikipedia.org/wiki/Survivorship_bias" }, see: ["statistics/sampling", "statistics/false-positives", "statistics/confounding"],
  },
};

/** Two riveted iron sheets with a rolled edge. Hits they stop leave bright dents. */
function armor(g, look, s, rot, dents) {
  const [w, h] = SHEET, drop = (1 - smooth(s.armor)) * 60, shape = (d) => { const c = 8; return [[-w + d + c, -h + d], [w - d - c, -h + d], [w - d, -h + d + c], [w - d, h - d - c], [w - d - c, h - d], [-w + d + c, h - d], [-w + d, h - d - c], [-w + d, -h + d + c]].map(([x, y]) => [x, y + 0.23 * x]); };
  g.with({ rot, alpha: phase(s.armor, 0, 0.4) }, () => { for (const k of [-1, 1]) g.with({ scale: [k, 1] }, () => g.with({ at: [s.ax + drop * 0.4, s.ay + drop] }, () => {
    g.with({ at: [5 * k, 9] }, () => g.poly(shape(0), { fill: look.shadow, alpha: 0.3 }));
    g.poly(shape(0), { fill: g.linear([-w * k, -h], [w * k, h], [[0, shade(look.iron, 0.5)], [0.35, shade(look.iron, 0.24)], [1, shade(look.iron, -0.05)]]), stroke: look.edge, width: 1.4 }).poly(shape(4), { stroke: shade(look.iron, 0.62), width: 1, alpha: 0.6 });
    const ring = shape(9); for (let i = 0; i < 8; i++) { const a = ring[i], b = ring[(i + 1) % 8], n = Math.max(1, Math.round(dist(a, b) / 14)); for (let j = 0; j < n; j++) { const p = P(a, b, j / n), spot = [(p[0] + s.ax) * k, p[1] + s.ay]; if (!dents.some((d) => dist(d[1], spot) < 7.5)) g.circle(p, 2.1, { fill: shade(look.iron, 0.45), stroke: look.edge, width: 0.7 }); } }
  })); });
  for (const [p] of dents) g.circle(p, r * 0.9, { fill: shade(look.iron, -0.35), alpha: s.armor }).circle(add(p, [r * 0.16, r * 0.2]), r * 0.62, { fill: shade(look.iron, 0.6), alpha: s.armor });
}

/** The hundred, parked under the drawing: solid if they came home, dashed if they did not. */
function fleet(g, look, s, planes, tall, clock) {
  const cols = 20, dx = tall ? 23.5 : 33, dy = tall ? 31 : 27, y0 = tall ? 366 : 298, k0 = tall ? 0.043 : 0.047, back = planes.filter((hits) => !lost(hits, s)).length;
  g.with({ alpha: s.fleet }, () => {
    planes.forEach((hits, k) => { const u = easeOut(part(clock, 0.25 + k * 0.016, 0.6 + k * 0.016)), gone = lost(hits, s); g.with({ at: [((k % cols) - (cols - 1) / 2) * dx, y0 + Math.floor(k / cols) * dy], rot: tall ? Math.PI / 2 : 0, scale: k0, alpha: u }, () => mini(g, look, { gone })); });
    g.type(`${back} of 100 came home`, [0, y0 + 5 * dy + 4], tall ? 24 : 21, { fill: look.ink, weight: 600, alpha: part(clock, 1.6, 2) });
  });
}
