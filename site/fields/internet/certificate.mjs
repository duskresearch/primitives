import { clamp, lerp, phase, rad, smooth, turn as spin } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { BK, CY, H, HOME, SLIP, STEP, asking, keeper, letterAt, page, ring, slip, slotAt, stamp, strap } from "./_certificate.mjs";

// The bank's page stands at 0,0. Harbor's page hangs one step above it, and above that is the phone. Every page hangs by its seal, in the ring of whoever sealed it.
// Every certificate has a serial number. These two were picked so that no other letter comes close to the right lines.
const TAIL = "no. 4535, good for 90 days", LONG = "no. 8430, good for 5 years", NUMBER = "4 718 302", abc = "abcdefghijklmnopqrstuvwxyz";
const KEEPER = [0, -STEP - H / 2 - 18 - 420], HUNG = [0, CY - STEP]; // the phone above, and where Lighthouse's ring hangs
const rolled = (v) => { const a = Math.min(24, Math.floor(v)); return { from: abc[a], to: abc[a + 1], t: v - a }; };
const loose = (v) => smooth(clamp(v)); // a page whose seal does not fit slides out of its ring
const FALL = 66, TIP = 7;
const slid = (c, d, side = 1) => ({ at: [side * 10 * d, c + FALL * d], rot: rad(TIP * side * d) }); // the page turns about its seal as it goes
const inside = (g, c, d, draw, side) => g.with(slid(c, d, side), () => g.with({ at: [0, -c] }, draw));
const moved = ([x, y], c, d, side = 1) => { const m = slid(c, d, side), p = spin([x, y - c], m.rot); return [p[0] + m.at[0], p[1] + m.at[1]]; };
const states = (s) => ({ harbor: loose(Math.max(s.lh, 1 - s.out)) * s.hold, bank: loose(s.lb) * s.hold });
const GRIP = 39; // between the ring and the letter it changes
const gripB = (s) => { const d = states(s); return moved(moved([letterAt("bank.example", 1), GRIP], CY, d.bank), CY - STEP, d.harbor, -1); };
const gripH = (s) => moved([letterAt("Harbor", 1), GRIP + 4 - STEP], CY - STEP, states(s).harbor, -1);
const spelled = (name, v) => name[0] + abc[Math.round(v)] + name.slice(2), told = (s) => `The bank's page says ${spelled("bank.example", s.lb)} and ${s.lb < 0.5 ? "hangs in its ring" : "has slipped out of its ring"}. The signer's page says ${spelled("Harbor", s.lh)} and ${s.lh < 0.5 ? "hangs in its ring" : "has slipped out of its ring, with the bank's page under it"}`;
const pull = (y0) => (p) => clamp((p[1] - y0) / 9, 0, 25);

export default {
  ask: "How does your phone know it has reached the real bank?",
  opening: { tilt: 0, lines: 0, side: 0, st: 900, swap: 0, up: 0, top: 0, out: 0, own: 0, copy: 0, fresh: 0, fail: 0, st2: 900, lb: 0, lh: 0, hold: 0 },
  frame: [-215, -200, 430, 400], tall: [-215, -230, 430, 460],
  title: { set: { tilt: -7, lines: 1, st: 150 }, frame: [-205, -262, 430, 425], tall: [-160, -330, 325, 470], room: [0.47, 0.05, 1.08, 1.02] },
  beats: [
    { say: "You open your bank. Before your phone lets you type a thing, the other side has to show a page with its name on it, its certificate. Many people call it an SSL certificate.", at: "br", set: { side: 1, tilt: 3 }, frame: [-515, -250, 740, 510], tall: [-215, -500, 430, 700] },
    { say: "Anyone can print a name. That is why a signer, here called Harbor, has checked who owns this one and pressed a seal onto the page.", at: "r", set: { st: 95 }, frame: [-205, -215, 450, 400], tall: [-165, -310, 345, 450] },
    { say: "Your phone draws fine lines from the words on the page. The grooves in the seal were cut from the same words. If the two meet, nothing has been changed.", at: "l", on: "paper", room: [0.36, 0, 1.14, 1], set: { lines: 1 }, frame: [-86, -124, 168, 104], tall: [-56, -136, 112, 128] },
    { say: "Change one letter,\nand the lines miss\nthe grooves.", size: "l", at: "r", set: { lines: 1, swap: 1 }, room: [0, 0.06, 0.6, 1], frame: [-164, -152, 364, 250], tall: [-158, -160, 316, 300] },
    { say: "Harbor keeps its stamp locked away and gives everyone a ring. The ring can test a seal. It can't make one.", at: "l", set: { lines: 1, up: 1 }, room: [0, 0, 1, 1], frame: [-391, -231, 537, 335.6], tall: [-140, -230, 280, 330] },
    { say: "But a thief could make a ring and write Harbor on it. So Harbor's ring comes on a page too, sealed by a bigger signer called Lighthouse.", at: "r", set: { lines: 1, up: 1 }, frame: [-215, -575, 430, 640], tall: [-215, -575, 430, 640] },
    { say: "Lighthouse's ring did not come over the internet. It was already in your phone when you bought it, one of more than a hundred.", at: "l", set: { lines: 1, up: 1, top: 1 }, frame: [-250, -946, 340, 250], tall: [-120, -950, 240, 270] },
    { say: "Everything hangs from something you already had. The ring in your phone holds Harbor's page, and Harbor's ring holds the bank's.", at: "r", set: { lines: 1, up: 1, top: 1, out: 1 }, room: [0.04, 0, 0.6, 1], frame: [-215, -700, 430, 910], tall: [-215, -750, 430, 950] },
    { say: "One hole is left. A thief can copy the bank's page, seal and all, and show it to you. The copy fits the ring too.", at: "bl", set: { lines: 1, up: 1, top: 1, out: 1, copy: 1 }, frame: [-230, -230, 900, 430], tall: [-162, -800, 676, 1000] },
    { say: "So your phone put a fresh number in its first hello. The bank seals all that was said so far, that number too. Only the bank has the stamp that fits the ring on its page. A seal the thief makes up slips out.", at: "bl", set: { lines: 1, up: 1, top: 1, out: 1, own: 1, copy: 1, fresh: 1, fail: 1, st2: 100 }, frame: [-250, 196, 850, 380], tall: [-134, -270, 622, 830] },
  ],
  play: { say: "Pull on a letter to change it. One of the two brings the whole chain down. Find it.", at: "r", set: { lines: 1, up: 1, top: 1, out: 1, hold: 1, own: 0, copy: 0, fresh: 0, fail: 0, st2: 900 }, room: [0.04, 0, 0.6, 1], frame: [-215, -690, 430, 930], tall: [-215, -720, 430, 980] },
  handles: [
    { key: "lb", min: 0, max: 25, step: 1, glide: true, label: "Second letter of the bank's name", from: 11, value: (s) => told(s), at: gripB, drag: pull(GRIP) },
    { key: "lh", min: 0, max: 25, step: 1, glide: true, label: "Second letter of Harbor's name", from: 11, value: (s) => told(s), at: gripH, drag: pull(GRIP + 4 - STEP) },
  ],
  buttons: [{ name: "off", label: "Take Lighthouse off", from: 11, lasts: 1.6, set: { out: 0 }, says: "Lighthouse's ring goes back into the phone. Harbor's page falls, the bank's page falls with it, and the phone says that this is not the bank" }, { name: "back", label: "Put it back", from: 11, lasts: 1.6, set: { out: 1 }, says: (s) => `Lighthouse's ring hangs under the phone again. ${told(s)}` }],
  thumb: 0, strip: [3, 4, 8, 10],
  draw(g, s, { look, tall }) {
    const d = states(s), side = tall ? [-60, -290] : [-385, 10], apart = tall ? 352 : 440, own = lerp(40, STEP + CY, s.own);
    if (s.side > 0.001) asking(g, look, [side[0] - (1 - s.side) * 900, side[1]]);
    // a page of the bank's, with its own ring below and the fresh number in it
    const bank = (paper, by, came, fail, roll) => {
      if (came > 0.001) g.with({ at: [0, STEP + CY - SLIP.cy + (1 - came) * 620] }, () => inside(g, SLIP.cy, fail, () => slip(g, look, { by, number: NUMBER, paper })));
      if (s.own > 0.001) { strap(g, look, 100, own - 96); g.with({ at: [0, own] }, () => ring(g, look, { who: "bank", name: "bank.example" })); }
      page(g, look, { name: "bank.example", by: "Harbor", tail: TAIL, lines: by === "bank" ? s.lines : 1, paper, roll });
    };
    if (s.copy > 0.001) g.with({ at: [apart * s.copy, 0] }, () => bank(mix(look.paper, look.sky, 0.42), "thief", phase(s.fresh, 0.2, 1), loose(phase(s.fail, 0.72, 1))));
    if (s.copy > 0.4) { const q = phase(s.copy, 0.42, 0.98); g.with({ at: [apart * s.copy, CY - 760 * (1 - q)] }, () => ring(g, look, { who: "Harbor", name: "Harbor", lift: 1 - q })); } // the ring that comes with Harbor's page tests the copy as well
    inside(g, CY - STEP, d.harbor, () => {
      inside(g, CY, d.bank, () => g.with({ rot: rad(s.tilt) }, () => bank(look.paper, "bank", phase(s.fresh, 0, 0.8), 0, s.swap > 0 ? { from: "a", to: "u", t: s.swap } : rolled(s.lb))));
      if (s.up > 0.001) g.with({ at: [0, -STEP - (1 - s.up) * 900] }, () => {
        strap(g, look, 100, STEP + CY - 96); g.with({ at: [0, STEP + CY] }, () => ring(g, look, { who: "Harbor", name: "Harbor" }));
        page(g, look, { name: "Harbor", by: "Lighthouse", tail: LONG, lines: 1, roll: rolled(s.lh) });
      });
    }, -1);
    if (s.top > 0.001) {
      const y = (s.top - 1) * 330, k0 = (10 * BK) / 104, slot = slotAt(HOME).map((v, i) => v * BK + KEEPER[i]), t = smooth(s.out), p = [lerp(slot[0], HUNG[0], t), lerp(slot[1], HUNG[1], smooth(t))], k = lerp(k0, 1, t);
      g.with({ at: [0, y] }, () => {
        strap(g, look, KEEPER[1] + 380, p[1] - 96 * k);
        keeper(g, look, KEEPER, { open: Math.max(d.harbor, d.bank), lit: 1 - s.out });
        if (s.out < 0.999) g.with({ blend: "screen" }, () => g.circle(slot, 34, { fill: g.radial(slot, 34, [[0, alpha(look.flash, 0)], [0.44, alpha(look.flash, 0)], [0.5, alpha(look.flash, 0.55 * (1 - s.out))], [1, alpha(look.flash, 0)]]) }));
        g.with({ at: p }, () => ring(g, look, { who: "Lighthouse", name: "Lighthouse", k, lift: 4 * t * (1 - t) }));
      });
    }
    if (s.st < 890) stamp(g, look, { at: spin([0, CY], rad(s.tilt)), lift: s.st, n: 12 });
    if (s.st2 < 890) stamp(g, look, { at: [0, STEP + CY], lift: s.st2, lean: [-1, -0.7], n: 9 });
  },
  notes: {
    answer: "The site shows a certificate, a page with its name and a seal. Your phone tests the seal with the signer's ring, and that ring hangs from one your phone already had. The site also seals what it and your phone have said, your phone's fresh number included. Only the real site can do that. Engineers call the stamp a private key and the ring a public key.",
    meet: [["This page", "Your browser tested a certificate for primitiv.es before it showed you the first line. On a computer, press the small mark beside the address and you can open it."], ["A signer that was robbed", "In 2011 a thief broke into DigiNotar, a Dutch signer, and made more than 500 false certificates, some of them for Google. Browsers took its ring off their lists, and within a month the company was bankrupt."], ["Passports", "The chip in a passport carries a seal made by the country that issued it. The gate at the airport tests it, and compares your face with the picture on the chip."], ["Apps", "Every app from the store carries a seal. On an iPhone, Apple makes it. Change one letter inside the app and the seal no longer fits, so the phone turns it away."]],
    number: ["90 days", "How long the certificate of this site is good for. Then a signer has to check the name again."],
    wrong: ["A padlock means that a site is honest.", "It means that you reached the name in the address bar, and that nobody on the way can read along. A thief who owns bunk.example can get a certificate for bunk.example, so read the name."],
    about: { name: "Public key certificate", wiki: "https://en.wikipedia.org/wiki/Public_key_certificate" }, see: ["computing/public-key", "internet/hash", "internet/key-exchange", "mechanics/pin-tumbler-lock"],
  },
};
