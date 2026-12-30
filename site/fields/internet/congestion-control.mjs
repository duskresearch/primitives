// Four places on one floor: a stop whose pile is full, the tray where the notes come back, one sender's trips, and below them the trips of two senders under one wire.
// The camera goes from one to the next. The piles are computed: every sender adds one card a trip until a card is lost, then goes on with half as many.
import { space } from "../../engine/solid.mjs";
import { clamp } from "../../engine/math.mjs";
import { LINE, N, OUT, TRAY, VIEW, ROOM, T, crowded, ends, finish, link, notes, row, spot, under, flat } from "./_congestion-control.mjs";

const down = (y, [a, b, c, d]) => [a, b + y, c, d], wide = (...f) => down(under(false), f), high = (...f) => down(under(true), f); // frames for the two senders, who stand further down the page

export default {
  ask: "How do millions of senders share one cable with nobody in charge?",
  live: true, still: 0.5, thumb: 8, strip: [2, 3, 5, 9],
  opening: { n: 0, m: 3, cap: 12, first: 9, fill: 5, back: 0 }, // n and m: how many trips the one sender and the two senders have made
  frame: [-2620, -330, 700, 560], tall: [-2510, -340, 420, 560],
  title: { set: { m: 14 }, frame: wide(586, -155, 859, 539), tall: high(50, -210, 600, 800) },
  beats: [
    { say: "Everything you send travels as small cards, called packets. They reach this stop faster than it can pass them on, so the extra ones pile up.", set: { m: 14 }, room: [0, 0, 1, 1], frame: [-2960, -385, 1010, 631], tall: [-2500, -340, 400, 560] },
    { say: "The pile has a limit. When it is full, the next card slides off and is lost. The stop tells nobody.", set: { fill: ROOM + 1 }, frame: [-2620, -240, 760, 520], tall: [-2490, -270, 380, 560] },
    { say: "For each card that arrives, the far side sends back a green note. A missing note is usually the only warning a sender gets.", at: "br", set: { fill: ROOM + 1, back: 1 }, frame: [-1175, -200, 750, 370], tall: [-826, -345, 448, 560] },
    { say: "A sender starts small. Each pile here is one trip. When all its notes come back, the next trip gets one more card.", at: "tr", set: { n: 5, back: 1 }, frame: [-80, -120, 640, 350], tall: [-85, -210, 620, 560] },
    { say: "One note is missing, so the next trip is cut to half.", size: "l", at: "r", set: { n: 14 }, frame: [1080, 160, 560, 470], tall: [230, 180, 480, 560] },
    { say: "Then it climbs again, one card at a time, until another card is lost. Nobody ever tells it the limit, so it keeps testing.", set: { n: N, m: 0 }, frame: [-90, -180, 1800, 1070], tall: [-130, -230, 900, 1530], room: [0.02, 0.075, 0.98, 0.875] },
    { say: "Now a second sender, in blue, shares the cable. It starts with far more cards. The brass wire marks 12, the most the cable can carry.", at: "r", set: { n: N }, frame: wide(-150, -230, 560, 430), tall: high(-150, -330, 560, 640) },
    { say: "With 11 blue cards and 3 coral they send two too many, and each loses one. Both cut to half, rounded down: blue to 5, coral to 1. The bigger pile gives up more.", at: "r", set: { n: N, m: 4 }, frame: wide(60, -232, 430, 480), tall: high(60, -270, 430, 560) },
    { say: "Each cut halves the gap between them, and each climb leaves it as it is. After a few rounds they share evenly, though each one watched only its own notes.", set: { n: N, m: N }, frame: wide(-210, -240, 1600, 1210), tall: high(-120, -250, 975, 1600), room: [0.02, 0.07, 0.98, 0.94] },
  ],
  play: { say: "Pull the wire up or down, or give blue a different start. Try to make it end unfair.", set: { n: N, m: N }, frame: wide(-190, -250, 1600, 1220), tall: high(-150, -300, 1035, 1640), room: [0.02, 0.07, 0.98, 0.94] },
  handles: [
    { key: "cap", min: 7, max: 16, step: 1, glide: true, label: "Cards the cable can carry on each trip", from: 10, value: (s) => `The cable carries ${Math.round(s.cap)} cards. ${finish(s)}`, at: (s, env) => { const e = ends(0, env.tall, N, true)[1]; return flat.p([...e, s.cap * T]); } },
    { key: "first", min: 1, max: 11, step: 1, glide: true, label: "Cards the blue sender starts with", from: 10, value: (s) => `Blue starts with ${Math.round(Math.min(s.first, s.cap - 1))} and coral with 1. ${finish(s)}`, at: (s, env) => { const o = spot(0, env.tall, true); return flat.p([o[0] - 54, o[1] - 62, clamp((1 + Math.min(s.first, s.cap - 1)) * T - 60, 14, 400)]); } },
  ],
  draw(g, s, env) {
    const { look, view, t, tall } = env, w = space(g, VIEW);
    if (view[0] < -1500) crowded(w, look, s, t);
    if (view[0] < 0) OUT(w, look, t, view, tall);
    if (view[0] < -300 && view[2] > -1600 && view[1] < 400) notes(w, look, TRAY[tall ? 1 : 0], s.back);
    if (view[2] > -200) { if (view[1] < 1500 && s.n > 0) row(w, look, { n: s.n, cap: 12, first: 0, two: false, tall, view }); if (view[3] > 700) row(w, look, { n: s.m, cap: s.cap, first: s.first, two: true, tall, view }); }
    w.done();
  },
  notes: {
    answer: "Each sender watches for lost cards. While everything arrives, it sends one more card on every trip. When a card is lost, it cuts back to half. A sender with a big share gives up more at each cut than one with a small share, so over many rounds they come out about even, if their trips take equally long. This is called congestion control.",
    meet: [["The first jam, 1986", "A link between two sites in Berkeley, less than half a kilometer apart, dropped from 32,000 bits a second to 40. Van Jacobson's fix, published two years later, included this rule. It is now part of TCP, the rules many computers follow when they send data."], ["A download that speeds up", "Transfers start slowly on purpose. At first the number of cards doubles each trip, then the careful one by one climb begins."], ["Video calls", "They can't wait long for lost pieces, so when many go missing they send a smaller, blurrier picture."], ["Newer senders", "Some also watch how long the notes take, because a slow note means that a pile is growing. And some stops can put a mark on a card, so a sender hears about a long pile before anything is lost."]],
    number: ["½", "The cut after a loss in the classic rule. Many phones and computers now use a gentler one, called CUBIC, that keeps about 70 percent."],
    wrong: ["The internet has a control room that directs traffic.", "No single room does. Billions of senders each slow down on their own when their cards go missing, and that keeps the cables from jamming."],
    about: { name: "TCP congestion control", wiki: "https://en.wikipedia.org/wiki/TCP_congestion_control" }, see: ["economics/tragedy-of-the-commons", "computing/queue", "internet/packets"],
  },
};
