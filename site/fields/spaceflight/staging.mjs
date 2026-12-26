import { P, add, clamp, lerp, part, phase, plot, polar, rad, range, smooth } from "../../engine/math.mjs";
import { STACK, alpha, booster, clock, craft, cutaway, earth, mix, onPage, plume, shade, ship, stars, tower, trail, upper } from "./parts.mjs";

// The field's rocket, in tons: an empty first stage of 40 with 510 of fuel and oxygen, an empty second stage of 10 with 190, and a ship of 25.
// Exhaust in kilometers a second: 2.9 for the big engines on the climb, 3.05 for them above the air, 3.41 for the small engine with the wide bell.
const D1 = 40, F1 = 510, D2 = 10, F2 = 190, SHIP = 25, LOST = 1.6; // LOST: speed eaten by gravity and air on the way up
const lift = 2.9 * Math.log((D1 + F1 + D2 + F2 + SHIP) / (D1 + D2 + F2 + SHIP));
/** Speed when all the fuel is gone, if the empty first stage is kept while a part `x` of the remaining fuel burns. */
const speedAt = (x) => { const top = D2 + F2 + SHIP, burnt = F2 * x; return lift + 3.05 * Math.log((top + D1) / (top + D1 - burnt)) + 3.41 * Math.log((top - burnt) / (D2 + SHIP)) - LOST; };

// ---- The trip around the Earth. Angles are true. Heights are drawn four times too big, or nobody could see them.
const RE = 6371, MU = 398600, R = 3000, C = [0, 4500], TOP = 200, tall4 = (km) => R + (km * R * 4) / RE;
const PAD = -19, DRY = -17.2, END = 9, height = (a) => (TOP * (1 - Math.exp(-(a - PAD) / 5.5))) / (1 - Math.exp(-(END - PAD) / 5.5));
const at = (a, km) => clock(a, tall4(km), C), letGo = (x) => lerp(DRY, END, x);
/** After the last fuel it only falls. Where to: degrees around from the end of the burn, and the height at each angle, from Newton's gravity. */
const fall = (x) => { const r = RE + TOP, v = speedAt(x), k = (v * v * r) / MU, e = k - 1, h = (f) => (r * k) / (1 + e * Math.cos(rad(f))) - RE; let reach = 360; for (let f = 1; f <= 180; f += 0.25) if (h(f) <= 0) { reach = f; break; } return { v, h, reach }; };
const EDGE = (() => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; fall(m).reach === 360 ? (lo = m) : (hi = m); } return lo; })(), FAR = fall(EDGE + 1e-6).reach;
/** Fast enough to stay up, the ship is shown further around the faster it goes, all the way at best. */
const trip = (x) => { const q = fall(x); return { ...q, up: x < EDGE, go: x < EDGE ? lerp(360, FAR, smooth(x / EDGE)) : q.reach }; };

const PIVOT = 255, stand = (o, rot, s = 1) => add(o, [Math.sin(rad(rot)) * -PIVOT * s, Math.cos(rad(rot)) * PIVOT * s]);
const inRocket = (o, rot, z) => onPage({ at: stand(o, rot), rot, pitch: 0 }, [0, 0, z]);
const TILT = 62, STEEP = 24, TANK = inRocket([0, 0], TILT, 122), JOINT = inRocket([0, 0], TILT, 236), TANK2 = inRocket([0, 0], STEEP, 130), JOINT2 = inRocket([0, 0], STEEP, 230);

export default {
  ask: "Why does a rocket throw most of itself away?",
  live: true, still: 0.9,
  opening: { rot: TILT, cut: 1, one: 0, two: 1, drop: 0, burn: 0, burn2: 0, race: 0, home: 0, go: 0, late: 1 },
  frame: [-330, -230, 660, 420], tall: [-200, -290, 400, 580],
  title: { set: { rot: 27, cut: 0, drop: 118, burn2: 1 }, frame: [-470, -275, 790, 500], tall: [-210, -330, 420, 640], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.8] },
  beats: [
    { say: "The first stage carries about 500 tons of fuel and oxygen, nearly three quarters of all there is. Its five engines burn it in about two and a half minutes.", at: "br", set: { one: 0.62, burn: 1 }, frame: [-300, -190, 600, 360], tall: [-190, -310, 380, 640] },
    { say: "What is left is an empty can, eight stories tall. It weighs 40 tons, and the rocket is still pushing it.", at: "br", set: { cut: 0.66 }, room: [0, 0, 1, 1], frame: [TANK[0] - 150, TANK[1] - 95, 300, 190], tall: [TANK2[0] - 100, TANK2[1] - 160, 200, 320] },
    { say: "The rocket drops the can and lights the engine hidden inside it.", size: "l", at: "tl", set: { cut: 0.66, drop: 92, burn2: 1 }, room: [0, 0, 1, 1], frame: [JOINT[0] - 175, JOINT[1] - 128, 320, 200], tall: [JOINT2[0] - 105, JOINT2[1] - 205, 210, 330] },
    { say: "Two rockets, almost out of fuel, start level and get the same push. One kept its empty can, so it weighs twice as much. It speeds up half as fast and falls behind.", at: "r", set: { rot: 0, two: 0, drop: 1500, burn2: 1, race: 1 }, frame: [-275, -368, 540, 722], tall: [-222, -378, 470, 742] },
    { say: "Keep the can to the end, and the ship runs out of fuel at 5.4 kilometers a second. That is too slow, and it drops into the sea. (Heights and ships are drawn far too big.)", at: "l", set: { rot: 0, two: 0, drop: 1500, burn2: 1, race: 2, home: 1, go: 1 }, frame: [-2250, 620, 4650, 2800], tall: [-1500, 700, 3000, 3200] },
    { say: "Drop it the moment it is empty, and none of the fuel that is left goes into pushing it. The ship reaches 7.9 kilometers a second, fast enough to fall all the way around the Earth, again and again.", at: "r", set: { rot: 0, two: 0, drop: 1500, race: 2, home: 1, go: 1, late: 0 }, frame: [-3700, 330, 7300, 7900], tall: [-3650, -700, 7300, 10400] },
  ],
  play: { say: "Keep the ship out of the sea. Drag the point where the empty can lets go, and find the last one that still works.", at: "l", set: { rot: 0, two: 0, drop: 1500, race: 2, home: 1, go: 1, late: 0.32 }, frame: [-3500, 480, 7200, 6400], tall: [-3500, -700, 7100, 10300] },
  handles: [{ key: "late", min: 0, max: 1, label: "How long the empty stage is kept", from: 7, at: (s) => at(letGo(s.late), height(letGo(s.late))), value: (s) => { const q = trip(s.late); return `${q.v.toFixed(1)} kilometers a second. ${q.up ? "The ship stays up, all the way around" : `The ship comes down ${Math.round((q.go * 111.2) / 100) * 100} kilometers from where the fuel ran out`}`; } }],
  strip: [0, 2, 4, 6],
  draw(g, s, env) {
    const { look, t, view, tall } = env, go = phase(s.go, 0.6, 1); s = { ...s, go, rot: tall ? Math.min(s.rot, STEEP) : s.rot };
    stars(g, look, { t, n: 190 });
    if (s.home > 0) globe(g, look, s, t);
    const lead = clamp(s.race), away = Math.max(0, s.race - 1);
    // the race: the noses start on one line. Same push, same time, so each goes as far as its weight allows: the push over the tons
    const run = phase(s.race, 0.45, 1) ** 2, far = (tons) => (RUN / tons) * run, level = 280 + LINE;
    if (s.race > 0.3 && away < 1) { const a = 1 - phase(s.home, 0, 0.16), w = phase(s.race, 0.3, 0.6); g.line([[-215, LINE], [lerp(-215, 232, w), LINE]], { stroke: look.hull, width: 1.6, dash: [7, 7], alpha: 0.7 * a }); }
    if (away < 0.99) first(g, look, s, t, add([lead * 112, level * phase(s.race, 0, 0.45) - far(35)], [0, -1], phase(away, 0, 0.8) * 2600));
    if (s.race > 0) { // the one that kept its empty stage comes in from below, and is the one we follow to the sea
      const p = at(END, height(END)), k = phase(s.home, 0.1, 0.62), seen = [lerp(view[0], view[2], 0.42), lerp(view[1], view[3], 0.45)], o = P(P([-140, level + (1 - phase(s.race, 0.05, 0.45)) * 900 - far(75)], seen, phase(s.home, 0, 0.25)), p, phase(s.home, 0.3, 0.62)), rot = lerp(0, END + 90, k), sc = lerp(1, SIZE, k), O = { at: stand(o, rot, sc), rot, scale: sc };
      if (s.go <= 0) { const pw = 1 - phase(s.home, 0.35, 0.6); plume(g, look, { at: O.at, rot, r: 12 * sc, len: 190 * sc, vac: 0.8, power: 0.75 * pw, t }); cutaway(g, look, { ...O, oxygen: 0, fuel: 0, oxygen2: 0.1, fuel2: 0.1, burn: 0.5 }); }
      const a = 1 - phase(s.home, 0, 0.16); if (a > 0.02) { speeding(g, look, [-140 + 62, LINE], 75, far(75), look.hull, a); speeding(g, look, [112 + 62, LINE], 35, far(35), look.flame, a); }
    }
  },
  notes: {
    answer: "An empty tank is dead weight. Once the first stage has burned its fuel, the rocket drops it, so the fuel that is left only has to push the smaller part on top. The same push on less weight gives more speed. Without staging, this rocket would fall back into the sea.",
    meet: [["The Moon rocket", "The Saturn V stood 111 meters tall on the pad. It dropped two whole stages in a little over nine minutes."], ["Fighter planes", "Many carry extra fuel in tanks under the wings, and let the tanks fall when they are empty. It is the same trick."], ["Boosters that come back", "A dropped stage is empty, but its engines still work. Since 2015, some have saved a little fuel, turned around and landed, to be filled and flown again."], ["An old idea", "Conrad Haas, who ran an arsenal in what is now Romania, drew rockets with several stages in the 1500s."]],
    number: ["2.5 km/s", "The extra speed this rocket gets by dropping its first stage as soon as it is empty. It is the difference between the sea and orbit."],
    about: { name: "Multistage rocket", wiki: "https://en.wikipedia.org/wiki/Multistage_rocket" }, see: ["spaceflight/rocket-equation", "spaceflight/booster-landing", "spaceflight/orbit"],
  },
};
const SIZE = 1.7, RUN = 9000, LINE = -66;
/** How far a rocket has pulled away from the starting line, and what it weighs. */
function speeding(g, look, p, tons, l, color, a) {
  if (l < 3) return; g.arrow(p, add(p, [0, -l]), { stroke: color, thick: 9, head: Math.min(26, l * 0.6), alpha: a }).label(`${tons} tons`, add(p, [-15, 24]), { size: 17, bold: true, color, anchor: "start", alpha: a * clamp(l / 60) });
}
/** A path that glows softly at its edges. */
function shine(g, look, pts, { color = look.flame, k = 1, ...o }) { for (const w of [22, 17, 12.5, 8.5]) g.line(pts, { stroke: color, width: w, alpha: 0.045 * k, blend: "screen", cap: "butt", join: "round" }); trail(g, look, pts, { color, glow: 0, ...o }); }
/** The rocket the page follows: solid, then opened from the nose down by a cut that travels along it. */
function first(g, look, s, t, o) {
  const { rot, drop } = s, pitch = -16 * (1 - phase(s.cut, 0, 0.3)), yaw = 20 * (1 - phase(s.cut, 0, 0.3)), O = { at: stand(o, rot), rot, pitch, yaw }, zc = lerp(660, -160, phase(s.cut, 0.2, 1)), low = onPage(O, [0, 0, -drop]);
  if (s.burn > 0) for (const x of [-21, 21, 0]) plume(g, look, { at: onPage(O, [x, 0, -drop]), rot, r: 12, len: 260, vac: 0.55, power: s.burn, t: t + Math.abs(x), seed: x + 21, glow: x ? 0 : 1 });
  const side = (above) => { const u = [Math.cos(rad(rot)), Math.sin(rad(rot))], v = [Math.sin(rad(rot)), -Math.cos(rad(rot))], q = (x, z) => add(add(O.at, u, x), v, z); return [q(-900, zc), q(900, zc), q(900, zc + (above ? 2600 : -2600)), q(-900, zc + (above ? 2600 : -2600))]; };
  const bell = onPage(O, [0, 0, STACK.upper]), fire = () => { if (s.burn2 > 0) plume(g, look, { at: bell, rot, r: 14.5, len: 210, vac: 0.92, power: s.burn2 * phase(drop, 50, 90), t }); };
  // the can first, then the fire once, then the part that flies on
  const below = s.cut < 1, above = s.cut > 0.2;
  if (below && drop < 1400 && zc > 19 - drop) g.with({ clip: side(false) }, () => craft(g, { ...O, at: low }, (w) => booster(w, look, { burn: s.burn, fins: 0 })));
  if (above && drop < 1400 && zc < 300 - drop) g.with({ clip: side(true) }, () => cutaway(g, look, { at: low, rot, oxygen: s.one, fuel: s.one, burn: s.burn, upper: false, ship: false }));
  fire();
  if (below && zc > STACK.upper) g.with({ clip: side(false) }, () => craft(g, O, (w) => { upper(w, look, { at: [0, 0, STACK.upper], burn: s.burn2, bell: drop > 1 }); ship(w, look, { at: [0, 0, STACK.ship], wings: 0, bell: false }); tower(w, look, { at: [0, 0, STACK.tower] }); }));
  if (above) g.with({ clip: side(true) }, () => cutaway(g, look, { at: O.at, rot, oxygen2: lerp(0.1, 1, s.two), fuel2: lerp(0.1, 1, s.two), burn2: s.burn2, drop: 2, booster: false }));
}
/** The Earth from the south, with the climb, the place where the can lets go, and where the ship ends up. */
function globe(g, look, s, t) {
  const x = s.late, a1 = letGo(x), q = trip(x), show = s.go, k = phase(s.home, 0.3, 0.66), climb = (a, b) => plot((a) => a, a, b, 60).map(([a]) => at(a, height(a)));
  earth(g, look, { c: C, r: R, roll: PAD, sun: [-0.7, 0.5, 0.5] });
  for (const [half, a] of [[72, 0.45], [62, 0.6], [50, 0.8]]) g.arc(C, R, rad(35 - half), rad(35 + half), { stroke: mix(look.edge, look.ground, 0.6), width: 2.2, alpha: a, cap: "butt" }); // a clean edge on the night side
  if (k > 0.02) shine(g, look, climb(PAD, lerp(PAD, a1, k)), { width: 4, color: look.hull, tail: 0.7, k: 0.5 });
  if (show <= 0) return;
  const burnt = lerp(a1, END, phase(show, 0, 0.2)), f = q.go * phase(show, 0.15, 1), path = [...(burnt - a1 > 0.05 ? climb(a1, burnt) : []), ...range(Math.max(2, Math.ceil(f / 1.5)), (i, n = Math.max(2, Math.ceil(f / 1.5))) => { const u = (i / (n - 1)) * f; return at(END + u, Math.max(0, q.h(u))); })];
  if (f > 0.05 || burnt - a1 > 0.05) shine(g, look, f > 0.05 ? path : climb(a1, burnt), { width: 4, tail: 0.8 });
  const sea = END + q.go, near = q.up ? 0 : phase(show, 0.9, 1), tip = at(END + f, Math.max(0, q.h(f)));
  if (near > 0) for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; g.with({ at: at(sea, 0), rot: rad(sea) }, () => g.ellipse([0, 0], 50 + 190 * u, 12 + 40 * u, { stroke: look.hull, width: 1.6, alpha: near * (1 - u) })); }
  // the empty can falls away from the place it was let go
  const fell = phase(show, 0, 0.5), c = a1 + 90 + 38 * fell, sz = lerp(SIZE, 2.5, fell), spot = polar(-1, rad(a1 - 90), [0, 0]), b = add(at(a1, height(a1)), spot, 190 * fell); craft(g, { at: stand(b, c, sz), rot: c, scale: sz, yaw: 10 }, (w) => booster(w, look, {}));
  const turn = END + f + lerp(0, 90, q.up ? 1 : 1 - phase(show, 0.7, 1) * (1 - smooth(part(q.go, 150, FAR)))); craft(g, { at: P(add(at(END, height(END)), polar(160 * SIZE, rad(END))), add(tip, polar(20, rad(END + f - 90))), phase(show, 0, 0.3)), rot: turn, scale: lerp(SIZE, 5, phase(show, 0, 0.5)) }, (w) => ship(w, look, { wings: 0, service: 0, at: [0, 0, -41] }));
  g.label(`${q.v.toFixed(1)} km/s`, at(END + 1, TOP + 210), { size: 17, bold: true, alpha: phase(show, 0.2, 0.5) });
}
