import { clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import { force, person } from "./parts.mjs";
import { around, carried, cracked, dome, floor, hull, LASTS, links, orbit, OUT, RINGS, ringTons, STEP, SUN, sunbeam, TIE, TOP, turned, wrap } from "./_dome.mjs";

// One stone dome, 20 m across and 1 m thick, with a hole in the top 5 m wide. You look up into it, walk around it, look down on one ring, and cut it open.
// It carries nothing but its own weight, about 1,500 tons. Red and blue are the forces along its rings, at the field's 2.2 units for a ton.
const mid = (k) => TOP + (k + 0.5) * STEP, ONE = 1, FAR = 2250, HIGH = 3500, NEAR = 2850; // the ring we lift out, and how far up the page it goes: on a big screen, on a phone, and on a phone once you stand closer to it

export default {
  ask: "How can a stone roof stay up with a hole in the top?",
  live: true, still: 0.6, strip: [2, 4, 5, 7],
  opening: { yaw: 14, pitch: 24, dist: 4600, spin: 1, hole: 1, lift: 1, back: 1, push: 0, cut: 0, sun: 0, low: 0, bands: 0, split: 0, tie: 0, pave: 1, haze: 1, ring: 0, at: 26 }, // lift: the ring rises out of the dome and up the page. back: its stones close up, and the dome is whole again
  frame: [-1250, -1200, 2500, 1500], tall: [-1150, -1700, 2300, 2700],
  title: { set: { lift: 0, back: 0, yaw: 0, pitch: -90, dist: 1050, sun: 1, low: 1, pave: 0 }, at: "bl", frame: [-1000, -1000, 2000, 2000], tall: [-900, -1000, 1800, 2000], room: [0.4, -0.12, 1.12, 1.12] },
  beats: [
    { say: "Start with one stone arch.", at: "l", set: { lift: 0, back: 0, spin: 0, hole: 0, pitch: 12, yaw: 24 }, frame: [-1200, -1230, 2400, 1560], tall: [-1050, -1500, 2100, 2200] },
    { say: "Turn it around its middle and it makes a round roof. That is a dome, and its stones now lie in rings.", at: "tl", room: [0.1, 0.19, 1, 1], set: { lift: 0, back: 0, spin: 1, hole: 0, pitch: 24, yaw: 24 }, frame: [-1250, -1230, 2500, 1800], tall: [-830, -1300, 1660, 2300] },
    { say: "Lift out one ring and look down on it. It is an arch lying on its side. Every stone is wider on the outside, so it can't slip through to the middle.", at: "r", set: { pitch: 90, yaw: 0, hole: 0, back: 0 }, frame: [-800, -800 - FAR, 1600, 1600], tall: [-780, -1000 - HIGH, 1560, 1900] },
    { say: "The stones lean in and jam against each other. An arch has two feet that push outward. A ring has none. The push goes all the way around and meets itself.", at: "l", set: { pitch: 90, yaw: 0, push: 1, cut: 1, sun: 1 }, room: [0.37, 0, 1, 1], frame: [-700, -640 - FAR, 1080, 1080], tall: [-300, -760 - NEAR, 900, 1050] },
    { say: "A finished ring holds itself up. The middle can stay open.", size: "l", at: "tl", room: [0.03, 0.225, 0.97, 0.99], set: { pitch: 7, yaw: 10, dist: 3600, cut: 1, sun: 1 }, frame: [-1150, -1150, 2300, 1330], tall: [-640, -1190, 1180, 1760] },
    { say: "Lower down, the stones carry everything above them, and that weight tries to push the rings wider. The red rings are squeezed. The blue ones are pulled apart.", at: "r", set: { pitch: 30, yaw: 14, bands: 1 }, room: [-0.12, 0.06, 0.66, 1.04], frame: [-1150, -1150, 2300, 1700], tall: [-850, -1300, 1700, 2100] },
    { say: "Stone cracks when you pull it. So this dome splits from the bottom up, like the peel of an orange.", at: "tl", set: { pitch: 34, yaw: 14, split: 1 }, room: [0.1, 0.16, 1, 1], frame: [-1350, -1050, 2700, 2060], tall: [-900, -1200, 1800, 2500] },
    { say: "An iron chain around the bottom takes the pull, and the cracks stay shut.", at: "bl", set: { pitch: 14, yaw: 14, dist: 3000, tie: 1, split: 0.05, haze: 0 }, room: [0, 0, 1, 0.72], frame: [-560, -330, 1120, 690], tall: [-330, -30, 660, 850] },
    { say: "The stones around the hole all try to fall in at once. They jam against each other, and none of them can. Around the bottom, the chain holds them together.", at: "l", set: { yaw: 0, pitch: -90, dist: 1050, bands: 1, tie: 1, pave: 0 }, frame: [-1000, -1000, 2000, 2000], tall: [-820, -1100, 1640, 2250] },
  ],
  play: { say: "Slide the ring down the dome and find where its push turns into a pull. Then cut the chain.", at: "tl", set: { bands: 0, ring: 1, tie: 1, pitch: 27, yaw: 14, dist: 4600, pave: 1 }, room: [0.02, 0.17, 1, 1], tallRoom: [0, 0.2, 1, 0.82], frame: [-1500, -1230, 3000, 2200], tall: [-1050, -1400, 2100, 2820] },
  buttons: [{ name: "snip", label: "Cut the chain", from: 10, lasts: LASTS + 0.7, says: "The cracks at the foot open wide, and the dome falls apart" }, { name: "again", label: "Mend it", from: 10, lasts: 0.4, says: "The chain is whole again, and the dome stands" }],
  handles: [{ key: "at", min: 17, max: 86, label: "How far down the dome the ring is, in degrees from the top", value: (s) => { const f = ringTons(s.at); return `${Math.round(s.at)} degrees from the top. The ring is ${f < 0 ? "squeezed" : "pulled apart"} with ${Math.round(Math.abs(f))} tons`; }, from: 10, at: front }],
  draw(g, s, env) {
    const { look, t } = env, eye = view(s, env), snip = env.since.snip, cut = snip < Infinity, under = s.pitch < 0;
    const split = s.tie > 0 && s.tie < 1 ? lerp(1, 0.05, phase(s.tie, 0.5, 0.97)) : s.split * (1 - clamp(s.bands * 2.2)); // the chain lands first, then draws the cracks shut
    const turn = cut ? turned(snip - 0.35) : cracked(150 * split), whole = 1 - clamp(turn * 60);
    // the sky in the hole, then the ground
    const up = clamp((-s.pitch - 5) / 40), still = cut ? 1 - phase(snip, 0.2, 0.5) : 1;
    if (up > 0) { const rim = around(eye, OUT, TOP + 2); g.poly(rim, { fill: look.linen, alpha: up }); }
    floor(g, look, eye, { shadow: s.spin * (1 - s.cut), paving: s.pave, haze: s.haze, alpha: clamp((s.pitch - 1) / 5) });
    // the front opens like a fan. Someone stands inside, and the sun falls in
    const open = 90 * phase(s.cut, 0.3, 1), a = [-430, 60, 0], inside = [], up1 = env.tall ? lerp(HIGH, NEAR, s.back) : FAR, tie = s.tie > 0 ? belt(g, look, eye, s, { snip, under, loose: cut ? 0 : 150 * split }) : null;
    if (open > 0 && !under) inside.push({ near: eye.near(a), paint: () => person(g, look, eye.p(a), { h: 172 * eye.scale(a), coat: look.slate }) });
    if (s.sun > 0 && !under) inside.push({ near: eye.near([0, 0, 500]), paint: () => light(g, look, eye, s, open) });
    const ring = { k: ONE, fly: s.lift > 0 && (s.lift < 1 || env.view[1] < 1000 - up1), home: s.lift <= 0 || s.back > 0.5, fan: 90 * phase(s.lift, 0, 0.3) * (1 - phase(s.back, 0, 0.5)), z: 460 * phase(s.lift, 0.2, 0.5) * (1 - phase(s.lift, 0.5, 1)), up: up1 * phase(s.lift, env.tall ? 0.24 : 0.35, 1) };
    tie?.back(); dome(g, look, { eye, hole: s.hole, spin: s.spin, ring, body: under || env.view[3] > -1300, turn, open, inside, coffers: phase(s.spin, 0.5, 1) });
    if (s.sun > 0 && under) light(g, look, eye, s, 0);
    // the push around one ring, seen from above
    if (s.push > 0) { const pts = around(eye, OUT - 50, mid(ONE), -90, 270).map(([x, y]) => [x, y - up1]); force(g, look, pts, { tons: ringTons(mid(ONE)), scale: eye.scale([0, 0, 900]), to: clamp(s.push * 2 - 1), t }); }
    // the force in every ring: a push near the top, a pull near the bottom
    if (s.bands > 0) for (let k = 0; k < RINGS; k++) wrap(g, look, eye, mid(k), { tons: ringTons(mid(k)), alpha: whole, grow: phase(s.bands, 0.5 + 0.03 * k, 0.78 + 0.03 * k), t, inside: under });
    if (s.ring > 0) wrap(g, look, eye, s.at, { tons: ringTons(s.at), alpha: whole * still, grow: phase(s.ring, 0.6, 1), t, inside: under });
    tie?.front();
  },
  notes: {
    answer: "A dome is built in rings. The stones in the top rings lean inward and jam against each other, like an arch bent into a circle, so none can fall and the middle can stay open. In a half ball the lower rings are pulled apart instead, so a chain or thick walls hold the bottom together.",
    meet: [
      ["The Pantheon, Rome", "Its concrete dome is almost 2,000 years old and 43 meters across. The hole in the top has no glass, so rain falls on the floor."],
      ["St. Peter's Basilica, Rome", "The dome was built with iron rings inside it, and it still cracked. In the 1740s Giovanni Poleni checked its shape with a hanging chain, and workers put more rings around it, like the rings on a barrel."],
      ["Igloos", "The builder needs no frame to hold up the roof. The blocks of snow lean on each other while the igloo is still being built."],
      ["Florence Cathedral, Italy", "There was not enough timber nearby to build a frame for its huge dome. It went up without one, with chains of stone and iron built inside it."],
    ],
    number: ["54°", "How far down from the top this dome stops squeezing and starts to pull apart. A half ball with no hole turns at 52 degrees."],
    wrong: ["A dome needs a stone in the middle to lock it.", "Any finished ring locks itself. The middle of the Pantheon has been open for about 1,900 years."],
    about: { name: "Dome", wiki: "https://en.wikipedia.org/wiki/Dome" }, see: ["architecture/arch", "architecture/catenary", "mechanics/wedge"],
  },
};
/** Where you stand. On a phone you stand higher, so that the dome fills a tall page. */
const view = (s, env) => orbit({ yaw: s.yaw, pitch: s.pitch + (env.tall ? 17 * clamp(s.pitch / 5) * clamp((90 - s.pitch) / 40) : 0), dist: s.dist });
/** The point of a ring that is nearest to you. */
function front(s, env) { const c = env.since.snip; return view(s, env).p(carried(s.at, 270 - s.yaw, c < Infinity ? turned(c - 0.35) : 0)); }
/** The iron chain around the foot, and the pull in it. It comes down over the dome like a hoop, then draws tight. back() paints the links behind the dome, front() the rest. */
const LOW = 86.6;
function belt(g, look, eye, s, { snip, under, loose }) {
  const R = OUT + 14 + loose, z0 = OUT * Math.cos(rad(LOW)), high = ((1 - phase(s.tie, 0, 0.55)) * (1400 - g.env.view[1])) / Math.max(0.3, eye.up), off = snip < Infinity ? phase(snip, 0, 0.9) ** 1.6 : 0;
  const m = (Math.atan2(eye.from[1], eye.from[0]) * 180) / Math.PI, from = (q) => ((((q - m + 180) % 360) + 360) % 360) - 180, u = (q) => 1 - Math.abs(from(q)) / 76; // u: 1 at the front, where it is cut, and 0 where the wall turns away
  const pos = (q) => { let r = R, a = q; if (off > 0) { a += Math.sign(from(q)) * 24 * off * u(q); r += off * (1900 + 2600 * u(q)); } return [r * Math.cos(rad(a)), r * Math.sin(rad(a)), z0 * (1 - off) + high]; };
  const faces = (q) => (eye.from[0] - R * Math.cos(rad(q))) * Math.cos(rad(q)) + (eye.from[1] - R * Math.sin(rad(q))) * Math.sin(rad(q)) > 0;
  return {
    back() { if (!off && !under && (high > 0 || loose > 9)) links(g, look, eye, pos, (q) => !faces(q)); },
    front() { // cut: both ends whip away
      if (!off) wrap(g, look, eye, LOW, { tons: TIE, R: OUT + 14, marks: false, grow: phase(s.tie, 0.8, 1), inside: under });
      links(g, look, eye, pos, (q) => (off ? u(q) > 0 : under || faces(q)));
    },
  };
}
/** Sunlight through the hole. */
function light(g, look, eye, s, open) {
  const dir = SUN.map((v, i) => lerp(v, [0.66, 0.4, -0.3][i], s.low)), b = sunbeam(dir), spot = b.map((q) => eye.p(q.spot)), rim = b.filter((q) => { const a = (Math.atan2(q.rim[1], q.rim[0]) * 180) / Math.PI; return Math.abs((a < 0 ? a : a - 360) + 90) >= open - 0.5; }).map((q) => eye.p(q.rim));
  g.with({ alpha: s.sun }, () => { g.poly(spot, { fill: alpha(look.linen, 0.62) }); g.poly(hull([...rim, ...spot]), { fill: alpha(look.linen, 0.2) }); });
}
