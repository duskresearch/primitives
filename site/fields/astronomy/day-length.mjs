import SKYLOOK from "./look.mjs";
import { clamp, cubic, deg, lerp, phase, rad, upto } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { add3, space, unit3 } from "../../engine/solid.mjs";
import { ROWS, cloth, cross, strip, sum, tag } from "./_day-length.mjs";
import { sky } from "./_sky.mjs";
import { FAR, TILT, earth, facing, pin, sunbeam } from "./parts.mjs";

// A circle of latitude is one day long. `day` counts from January 1 and sets where the Sun stands. Everything else follows from it.
// f is an angle around the ring: 0 is noon, 90 is six in the evening, 180 is midnight. Earth turns toward larger f.
const R = 100, JUN = 172, DEC = 355, LONDON = 51.5, bare = { look: SKYLOOK };
const over = (day) => deg(Math.asin(Math.sin(rad(TILT)) * Math.cos(((day - JUN) / 365) * 2 * Math.PI)));
/** The angle from noon to sunset, in degrees: 90 is a 12 hour day. Air bends the light and the Sun has a width, so it sets when its middle is 0.833 degrees down. */
const half = (la, day) => { const p = rad(la), d = rad(over(day)); return deg(Math.acos(clamp((Math.sin(rad(-0.833)) - Math.sin(p) * Math.sin(d)) / (Math.cos(p) * Math.cos(d)), -1, 1))); };
/** The Earth on that day, and the ring's own axes: a points north, e1 to noon, e2 to six in the evening. */
const scene = (s) => { const lean = 180 - ((s.day - JUN) / 365) * 360, t = rad(TILT), a = [Math.sin(t) * Math.cos(rad(lean)), Math.sin(t) * Math.sin(rad(lean)), Math.cos(t)], e1 = unit3(add3([-1, 0, 0], a, a[0])); return { lean, a, e1, e2: cross(a, e1) }; };
const view = (s, g) => space(g ?? bare, { yaw: 0, pitch: s.pitch });
const onRing = (s, f, up = 1.02) => { const q = scene(s), r = R * Math.cos(rad(s.la)) * up; return sum([q.a, R * Math.sin(rad(s.la))], [q.e1, r * Math.cos(rad(f))], [q.e2, r * Math.sin(rad(f))]); };
/** Where the cloth hangs: right of the globe, or under it on a phone. */
const hang = (s, tall) => (tall ? { x: -116, y: 158 + 330 * s.apart, w: 250, h: 300 } : { x: 170 + 270 * s.apart, y: -122, w: 264, h: 238 }), row = (b, day) => b.y + ((day - 0.5) / 365) * b.h;
const MONTHS = [["Jan", 16], ["Mar", 75], ["Jun", JUN], ["Sep", 258], ["Dec", DEC]], LONG = [["January", 31], ["February", 28], ["March", 31], ["April", 30], ["May", 31], ["June", 30], ["July", 31], ["August", 31], ["September", 30], ["October", 31], ["November", 30], ["December", 31]];
const date = (day) => { let d = Math.round(day), i = 0; while (d > LONG[i][1]) d -= LONG[i++][1]; return `${LONG[i][0]} ${d}`; };
const time = (f, short) => { const m = Math.round(f * 8), h = Math.floor(m / 60), r = m % 60, one = (n, l, a) => (short ? `${n} ${a}` : `${n} ${l}${n === 1 ? "" : "s"}`); return m >= 1440 ? "24 hours of light" : m ? `${[h && one(h, "hour", "h"), r && one(r, "minute", "min")].filter(Boolean).join(" ")} of light` : "No sunrise"; };

export default {
  ask: "Why does London get more than sixteen hours of daylight in June and less than eight in December?",
  live: true, still: 0,
  opening: { pitch: 24, day: JUN, la: LONDON, th: -50, u: 0, wide: 12, cloth: 0, name: 1, line: 0, apart: 0, aside: 0, noon: 0, both: 0 },
  frame: [-190, -150, 380, 300], tall: [-130, -170, 260, 340],
  title: { set: { u: 0.5, th: -20, name: 0, wide: 24, aside: 1 }, room: [0, 0, 1, 1], frame: [-270, -138, 560, 350], tall: [-118, -142, 244, 330], tallRoom: [0, 0.085, 1, 0.7] },
  beats: [
    { say: "London rides around this ring once a day as Earth turns. The gold part is in sunlight. The dark part is in night.", at: "r", set: { th: 62 }, frame: [-150, -128, 262, 250], tall: [-118, -146, 236, 276], tallRoom: [0, 0.085, 1, 0.81] },
    { say: "Sunset is Earth carrying London out of the light.", at: "bl", set: { th: half(LONDON, JUN), wide: 8 }, frame: [-66, -108, 128, 76], tall: [-40, -112, 80, 100] },
    { say: "Cut the June ring at midnight and lay it flat. It is a ruler one day long, and more than sixteen and a half hours of it are gold.", at: "bl", set: { th: 180, u: 1, wide: 40, name: 0 }, frame: [-118, -138, 520, 272], tall: [-150, -140, 300, 440], tallRoom: [0, 0.085, 1, 0.81] },
    { say: "By December Earth is on the other side of the Sun, and London leans away from it. Less than eight hours of its ring are still gold.", at: "bl", set: { th: 360, u: 1, wide: 40, day: DEC, name: 0 }, frame: [-118, -138, 520, 272], tall: [-150, -140, 300, 440], tallRoom: [0, 0.085, 1, 0.81] },
    { say: "Weave a year of rulers into a cloth. The gold swells toward June, then shrinks again.", size: "l", at: "l", set: { th: 540, u: 1, wide: 40, day: DEC, cloth: 1, name: 0, apart: 1 }, frame: [426, -160, 322, 304], tall: [-155, 440, 310, 380], tallRoom: [0, 0.085, 1, 0.81] },
    { say: "On the equator the edge of night always cuts the ring in half. Every day there has about twelve hours of light.", at: "bl", set: { th: 700, u: 1, day: DEC, la: 0, cloth: 1, name: 0, line: 1 }, frame: [-124, -152, 600, 284], tall: [-155, -114, 310, 588], tallRoom: [0, 0.085, 1, 0.81] },
    { say: "Near the pole in June the whole ring stays in the light, even at midnight. The Sun never sets.", at: "bl", set: { th: 860, u: 1, day: JUN, la: 75, cloth: 1, name: 0, line: 1, pitch: 50, noon: 1 }, frame: [-112, -116, 210, 104], tall: [-86, -112, 112, 150], tallRoom: [0, 0.085, 1, 0.83] },
    { say: "Earth leans. In June London leans toward the Sun, and most of its ring is gold. In December it leans away, and most of the ring is dark.", at: "bl", set: { th: 1140, u: 1, day: JUN, cloth: 1, name: 0, line: 1, both: 1 }, frame: [-124, -152, 600, 284], tall: [-155, -114, 310, 588], tallRoom: [0, 0.085, 1, 0.81] },
  ],
  play: { say: "Pull the red thread to June and slide the ring north until the Sun never sets. Then pull it to December.", at: "bl", set: { la: LONDON, day: 100, line: 1, both: 0 }, frame: [-124, -152, 600, 284], tall: [-155, -114, 310, 588], tallRoom: [0, 0.085, 1, 0.81] },
  handles: [
    { key: "la", min: -40, max: 80, label: "How far north the ring is, in degrees", value: (s) => `${Math.abs(Math.round(s.la))} degrees ${s.la < 0 ? "south" : "north"}. ${time(half(s.la, s.day))}`, from: 9, at: (s) => view(s).p(onRing(s, 70)) },
    { key: "day", min: 1, max: 365, label: "Day of the year", value: (s) => `${date(s.day)}. ${time(half(s.la, s.day))}`, from: 9, at: (s, env) => { const b = hang(s, env.tall); return [env.tall ? b.x + b.w : b.x, row(b, s.day)]; } },
  ],
  draw(g, s, env) {
    const { look, t, tall, px } = env, q = scene(s), w = view(s, g), b = hang(s, tall), f0 = half(s.la, s.day), gold = mix(look.sun, look.light, 0.4), dark = mix(look.ground, look.sea, 0.34), tint = { gold, dark };
    sky(g, look, { t, n: 170 });
    sunbeam(g, look, w.p([-900, 0, 0]), [0, 0], { half: R * 0.99, t, alpha: 0.8 });
    const E = { r: R, tilt: TILT, lean: q.lean, sun: FAR, axis: 1, cities: 0.9 }; E.spin = facing(E, 0, FAR) + s.th;
    earth(w, look, E);
    const ring = { c: sum([q.a, R * Math.sin(rad(s.la))]), r: R * Math.cos(rad(s.la)) * 1.02 }; strip(w, look, q, { ring, f0, wide: Math.min(s.wide, 12), to: { at: [0, 0], w: 1 }, ...tint });
    const at = onRing(s, s.th); if (s.la === LONDON) pin(w, look, at, at, { h: 12, r: 3 });
    if (s.name > 0) w.label("London", add3(at, unit3(at), 20), { size: 17, bold: true, alpha: s.name, shift: [0, -14] });
    // the strip that was cut loose, the June one it leaves behind, and the row of the cloth where each of them ends up
    const fold = phase(s.cloth, 0.08, 0.42), flat = (day) => { const k = clamp((day - JUN) / (DEC - JUN)), x = tall ? 58 * s.aside : 216 + 152 * s.aside, y = tall ? lerp(176 - 6 * s.aside, 262, k) : lerp(20 - 29 * s.aside, 86, k); return { at: [lerp(x, b.x + b.w / 2, fold), lerp(y, row(b, day), fold)], w: lerp(tall ? 286 : lerp(350, 300, s.aside), b.w, fold) }; }, thin = lerp(s.wide, b.h / ROWS, fold);
    // while it still hugs the globe, its far half stays behind the globe
    const loose = s.u > 0 && s.cloth < 0.98, june = () => strip(w, look, q, { ring, to: flat(JUN), f0: half(s.la, JUN), u: s.u, wide: thin, ...tint }), hugs = loose && s.u < 0.55; if (hugs) june(); w.done();
    cloth(g, look, b, s.la, s.cloth, half, tint);
    if (loose) {
      const A = flat(JUN), B = flat(s.day), far = B.at[1] - A.at[1], shown = phase(s.u, 0.92, 1) * (1 - phase(s.cloth, 0, 0.12)), name = (day, m, a) => g.label(`${date(day)}: ${time(half(s.la, day))}`, [m.at[0], m.at[1] - thin / 2 - 15 * px], { size: tall ? 15 : 18, bold: true, alpha: a });
      // later days slide out from under the June ruler
      if (far > 0.01) { strip(w, look, q, { ring, to: B, f0, u: 1, wide: thin, ...tint }); w.done(); name(s.day, B, shown * phase(far, thin + 22 * px, thin + 36 * px)); }
      if (!hugs) { june(); w.done(); } name(JUN, A, shown);
    }
    const a = phase(s.cloth, 0.7, 1); if (a <= 0) return;
    for (const [l, x, anchor] of [["midnight", 0, "start"], ["noon", 0.5, "middle"], ["midnight", 1, "end"]]) g.label(l, [b.x + b.w * x, b.y - 11 - (x === 0.5 && b.w < 150 * px ? 25 : 11) * px], { size: 13, color: look.soft, alpha: a, anchor });
    for (const [l, d] of MONTHS) g.label(l, [tall ? b.x - 8 * px : b.x + b.w + 10 * px, row(b, d)], { size: 13, color: look.soft, alpha: a, anchor: tall ? "end" : "start" });
    if (s.line <= 0) return;
    // midnight on the ring is tied to midnight on the cloth
    const y = row(b, s.day), m = w.p(onRing(s, 180)), e = [tall ? b.x + b.w : b.x, y], sag = tall ? cubic(m, [e[0] + 24, m[1] - 6], [e[0] + 24, lerp(m[1], y, 0.6)], e) : cubic(m, [lerp(m[0], e[0], 0.35), lerp(m[1], y, 0.45) + 16], [lerp(m[0], e[0], 0.7), y + 9], e), path = upto([...sag, [tall ? b.x : b.x + b.w, y]], phase(s.line, 0.4, 1));
    if (path.length > 1) g.line(path, { stroke: look.edge, thick: 2.2, cap: "butt" }).line(path, { stroke: look.rust, thick: 1.2, cap: "butt" });
    g.circle(m, 1.6, { fill: look.rust, stroke: look.edge, width: 1 }).label("midnight", [m[0] - 32 * px, m[1] - 8 * px], { size: 15, bold: true, alpha: phase(s.noon, 0.75, 1), anchor: "end", to: m });
    const said = (f) => (env.low ? time(f, true).replace(" of light", "") : time(f, tall)); tag(g, look, said(f0), [b.x + b.w / 2, y], env.low && s.both > 0 ? -1 : lerp(1, -1, phase(s.day, 285, 320)), phase(s.line, 0.9, 1));
    if (s.both > 0) { // the shortest day beside the longest
      const yD = row(b, DEC), l = [[b.x, yD], [lerp(b.x, b.x + b.w, phase(s.both, 0.3, 0.85)), yD]]; g.line(l, { stroke: look.edge, thick: 2.2, cap: "butt" }).line(l, { stroke: look.rust, thick: 1.2, cap: "butt" });
      tag(g, look, said(half(s.la, DEC)), [b.x + b.w / 2, yD], -1, phase(s.both, 0.8, 1));
    }
  },
  notes: {
    answer: "Because Earth leans. In June London leans toward the Sun, so most of the circle it rides each day lies in sunlight. In December it leans away, and most of that circle lies in the dark. Earth turns at the same speed all year, so a longer stretch of light is a longer day.",
    meet: [
      ["Midnight sun", "In Svalbard, far north in Norway, the Sun does not set from about April 19 to August 23. You can stand in sunshine at midnight."],
      ["Equal day and night", "Around March 20 and September 22 the edge of night runs through both poles. It cuts every ring in half, all over the world."],
      ["Poinsettias", "The leaves turn red only after weeks of long nights. That is why growers keep them in the dark for part of each day."],
      ["Moving the clocks", "Many countries set their clocks an hour ahead for summer, so more of the long daylight falls in the evening."],
    ],
    number: ["9 hours", "The extra daylight London gets on the longest day in June, compared with the shortest day in December, to the nearest hour."],
    wrong: ["Summer days are longer because Earth turns more slowly.", "Earth takes the same 24 hours to turn in every season. What changes is how much of each turn a place spends in the light."],
    about: { name: "Daytime", wiki: "https://en.wikipedia.org/wiki/Daytime" }, see: ["astronomy/seasons", "astronomy/axial-tilt", "cartography/latitude-and-longitude", "plants/phototropism"],
  },
};
