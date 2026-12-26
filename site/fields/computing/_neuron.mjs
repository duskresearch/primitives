// The animals on the cards of the neuron page, cut like linoleum: one dark shape, with the light lines cut out of it.
// Each is drawn in a box 200 wide and 200 high, centered on 0,0, standing on y = 88.
import { shade } from "../../engine/color.mjs";

const cut = (g, look, d, w = 4) => g.line(d, { stroke: look.cream, thick: w });
export const ANIMALS = {
  Turtle(g, look) {
    const k = look.plum;
    g.poly("M-66 62 C-84 58 -96 66 -98 72 C-86 76 -72 76 -60 72 Z", { fill: k }); // tail
    g.poly("M-58 56 C-70 66 -72 80 -66 88 L-34 88 C-32 76 -28 68 -22 60 Z M28 58 C26 70 28 80 36 88 L66 88 C66 74 62 64 54 54 Z", { fill: shade(k, -0.25) }); // legs
    g.poly("M50 48 C62 40 66 24 70 8 C74 -8 92 -10 98 4 C101 10 99 16 94 18 C88 21 84 26 82 34 C80 48 70 62 54 66 Z", { fill: k }); // neck and head, with a hooked beak
    g.poly("M-76 58 C-74 8 -40 -24 -6 -24 C34 -24 58 10 62 54 C64 62 58 66 50 66 L-66 68 C-74 68 -77 64 -76 58 Z", { fill: k });
    cut(g, look, "M-72 52 C-40 58 20 58 60 48"); cut(g, look, "M-44 -6 L-30 20 L8 20 L24 -10 M-30 20 L-42 53 M8 20 L18 54 M-30 20 L-66 22 M8 20 L52 18", 3.4);
    g.circle([84, 2], 3.6, { fill: look.cream }); cut(g, look, "M86 14 L97 12", 2.4);
  },
  Penguin(g, look) {
    const k = look.plum;
    g.poly("M-22 80 C-34 82 -40 88 -40 92 L-2 92 L0 80 Z M10 80 L8 92 L46 92 C44 86 36 80 24 80 Z", { fill: look.copper });
    g.poly("M4 -96 C-18 -98 -30 -82 -30 -62 C-32 -46 -46 -30 -50 0 C-54 34 -46 66 -26 86 C-10 94 22 94 34 84 C52 62 54 26 46 -4 C40 -28 34 -42 34 -58 C40 -60 54 -58 64 -56 C56 -66 44 -74 34 -78 C28 -90 18 -96 4 -96 Z", { fill: k });
    g.poly("M18 -52 C4 -44 -10 -20 -14 6 C-18 38 -10 68 4 82 C20 88 32 80 38 66 C46 40 44 8 36 -14 C32 -28 26 -42 18 -52 Z", { fill: look.cream }); // the white front
    g.poly("M-34 -30 C-54 -12 -66 22 -66 54 C-56 48 -40 24 -34 4 Z", { fill: shade(k, -0.2) }); // flipper
    cut(g, look, "M-33 -26 C-28 -4 -34 22 -52 46", 3.4); g.circle([14, -74], 4, { fill: look.cream }); g.poly("M34 -78 C44 -74 56 -66 64 -56 C54 -58 42 -60 34 -58 Z", { fill: look.copper });
  },
  Bat(g, look) {
    const k = look.plum, side = "M0 -30 C-10 -22 -18 -20 -26 -30 C-40 -50 -62 -62 -98 -54 C-92 -30 -92 -6 -96 22 C-84 10 -72 8 -62 20 C-54 10 -42 12 -34 28 C-28 22 -18 24 -12 36 C-8 48 -4 54 0 58 Z";
    for (const f of [1, -1]) g.with({ scale: [f, 1] }, () => { g.poly(side, { fill: k }); cut(g, look, "M-26 -28 C-44 -20 -54 0 -62 18 M-28 -28 C-56 -30 -78 -10 -94 18 M-24 -26 C-30 -8 -34 8 -34 24", 2.6); g.poly("M-4 -48 C-8 -58 -16 -66 -20 -70 C-22 -58 -20 -46 -14 -38 Z", { fill: k }); });
    g.ellipse([0, -36], 15, 16, { fill: k }).ellipse([0, 6], 17, 38, { fill: shade(k, -0.2) });
    g.circle([-6, -38], 2.8, { fill: look.cream }).circle([6, -38], 2.8, { fill: look.cream }); cut(g, look, "M-7 -12 L-4 -4 M5 -10 L7 -2 M-3 6 L0 14 M-8 14 L-5 22 M6 16 L8 24", 2.4);
  },
  Robin(g, look) {
    const k = look.plum;
    cut(g, { cream: look.plum }, "M2 58 L-2 90 M-2 90 L-16 92 M-2 90 L12 92 M20 56 L20 90 M20 90 L6 92 M20 90 L34 92", 4);
    g.poly("M-96 34 C-76 18 -62 8 -48 -6 C-34 -30 -12 -40 6 -48 C12 -72 36 -84 56 -72 C64 -66 68 -62 70 -54 L92 -46 L68 -40 C66 -20 62 8 48 34 C34 58 4 68 -20 56 C-36 48 -50 40 -90 48 Z", { fill: k });
    g.poly("M68 -40 C66 -20 62 8 48 34 C40 48 26 56 12 58 C26 36 28 8 26 -14 C24 -34 36 -50 54 -52 C60 -50 66 -46 68 -40 Z", { fill: look.copper }); // the breast
    cut(g, look, "M-46 4 C-30 -14 -8 -20 8 -12 C12 12 -4 34 -28 38 C-20 28 -12 16 -8 6 M-40 20 C-30 18 -22 12 -16 4", 3.4); g.circle([50, -58], 4, { fill: look.cream });
  },
  Butterfly(g, look) {
    const k = look.plum;
    for (const f of [1, -1]) g.with({ scale: [f, 1] }, () => {
      g.poly("M-4 -12 C-24 -60 -62 -78 -90 -66 C-96 -36 -80 -2 -40 6 C-20 8 -8 2 -4 -12 Z", { fill: k }).poly("M-4 0 C-30 4 -62 14 -66 40 C-66 64 -44 76 -28 66 C-14 54 -6 28 -4 0 Z", { fill: shade(k, -0.2) });
      cut(g, look, "M-14 -16 C-30 -40 -54 -54 -78 -54 M-16 -10 C-36 -20 -58 -26 -74 -26 M-14 12 C-26 22 -40 36 -48 52", 3); g.circle([-62, -40], 7, { fill: look.copper }).circle([-46, 40], 6, { fill: look.copper });
      g.line("M-2 -34 C-8 -56 -18 -70 -28 -76", { stroke: k, thick: 3 });
    });
    g.ellipse([0, 2], 5.5, 38, { fill: shade(k, -0.4) });
  },
  Cat(g, look) {
    const k = look.plum;
    g.line("M34 78 C74 82 92 54 74 26 C66 14 70 2 80 0", { stroke: k, thick: 13 });
    g.poly("M-48 -52 C-52 -68 -50 -84 -46 -94 C-36 -90 -28 -82 -24 -76 C-16 -79 -6 -79 2 -76 C8 -84 16 -90 24 -94 C28 -82 28 -66 24 -52 C24 -36 16 -26 8 -20 C30 -6 46 24 46 54 C46 72 42 84 36 90 L-42 90 C-48 60 -46 10 -30 -20 C-40 -26 -48 -38 -48 -52 Z", { fill: k });
    cut(g, look, "M-14 88 L-14 40 M12 88 C2 66 10 40 32 38", 3.4); g.ellipse([-26, -54], 5, 6, { fill: look.cream }).ellipse([4, -54], 5, 6, { fill: look.cream });
    cut(g, look, "M-15 -42 L-11 -38 L-7 -42 M-36 -40 L-58 -44 M-36 -36 L-57 -34 M14 -40 L36 -44 M14 -36 L35 -34", 2.4);
  },
  Fish(g, look) {
    const k = look.plum;
    g.poly("M-60 4 C-72 -10 -86 -26 -98 -34 C-92 -10 -92 18 -98 42 C-86 34 -72 20 -60 6 Z M-20 -34 C-6 -58 22 -60 36 -54 C32 -44 32 -36 34 -28 Z M-6 36 C0 52 14 58 26 58 C24 48 26 40 28 34 Z", { fill: shade(k, -0.2) });
    g.poly("M-66 4 C-40 -30 0 -44 36 -38 C66 -32 88 -14 96 4 C86 24 62 40 32 42 C-6 44 -42 30 -66 4 Z", { fill: k });
    cut(g, look, "M52 -28 C42 -10 42 16 52 32 M-30 -6 C-24 0 -24 8 -30 14 M-8 -18 C-2 -12 -2 -4 -8 2 M-8 10 C-2 16 -2 24 -8 30 M16 -14 C22 -8 22 0 16 6 M16 12 C22 18 22 24 16 30", 3); g.circle([70, -8], 4.4, { fill: look.cream });
  },
  Owl(g, look) {
    const k = look.plum;
    for (const f of [1, -1]) g.line([[[f * 13, 82], [f * 10, 94]], [[f * 20, 82], [f * 20, 95]], [[f * 27, 82], [f * 30, 94]]], { stroke: look.copper, thick: 6 });
    g.poly("M-44 -62 C-56 -78 -60 -92 -57 -102 C-46 -93 -32 -88 -18 -87 L18 -87 C32 -88 46 -93 57 -102 C60 -92 56 -78 44 -62 C56 -44 62 -12 58 22 C54 62 32 86 0 88 C-32 86 -54 62 -58 22 C-62 -12 -56 -44 -44 -62 Z", { fill: k });
    for (const f of [1, -1]) {
      g.poly(`M${f * 50} -34 C${f * 68} -4 ${f * 70} 40 ${f * 44} 70 C${f * 34} 44 ${f * 34} -2 ${f * 50} -34 Z`, { fill: shade(k, -0.25) }); cut(g, look, `M${f * 46} -22 C${f * 34} 4 ${f * 34} 42 ${f * 43} 64`, 3);
      g.circle([f * 21, -51], 21, { fill: look.cream }).circle([f * 19, -50], 11, { fill: k }).circle([f * 22, -54], 3, { fill: look.cream }); cut(g, look, `M${f * 4} -78 C${f * 18} -82 ${f * 34} -84 ${f * 46} -92`, 3);
    }
    g.poly("M-8 -46 C-4 -50 4 -50 8 -46 L0 -26 Z", { fill: look.copper });
    for (const [y, n] of [[-6, 3], [14, 4], [34, 3], [54, 2]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 16; cut(g, look, `M${x - 5} ${y - 5} L${x} ${y + 3} L${x + 5} ${y - 5}`, 3); }
  },
  Platypus(g, look) {
    const k = look.plum;
    g.poly("M-46 34 C-66 22 -90 24 -100 42 C-102 58 -84 72 -64 70 C-54 68 -48 62 -44 56 Z", { fill: shade(k, -0.25) }); cut(g, look, "M-92 44 L-58 48 M-86 58 L-56 58 M-80 34 L-58 40", 2.6); // the flat tail
    g.poly("M-34 66 C-44 74 -52 84 -54 90 L-16 90 C-16 80 -14 72 -10 66 Z M26 62 C24 74 22 84 16 90 L56 90 C56 80 52 70 46 62 Z", { fill: shade(k, -0.25) });
    g.poly("M62 14 C74 10 92 14 101 22 C104 28 100 34 92 35 C80 37 68 36 58 34 Z", { fill: look.copper }); g.circle([88, 20], 2, { fill: shade(look.copper, -0.5) }); // the bill
    g.poly("M-56 52 C-54 18 -24 -4 6 -4 C22 -4 30 -10 44 -12 C62 -14 74 0 72 16 C70 30 60 38 52 46 C46 66 26 76 -4 76 C-34 76 -56 72 -56 52 Z", { fill: k });
    g.circle([54, 2], 3.8, { fill: look.cream }); cut(g, look, "M-40 34 L-32 24 M-26 24 L-18 14 M-12 16 L-4 8 M-34 52 L-26 42 M-18 40 L-10 30 M-2 30 L6 20 M12 22 L20 12 M-16 58 L-8 48 M2 50 L10 40 M20 42 L28 32", 3);
  },
  /** Squid have beaks, and this kind leaps out of the sea and glides on its fins and arms. */
  "Flying squid"(g, look) {
    const k = look.plum;
    g.line([[[-98, 82], [-88, 75], [-77, 82], [-66, 89], [-55, 82], [-44, 75], [-33, 82]], [[-60, 97], [-49, 90], [-38, 97], [-27, 104], [-16, 97], [-5, 90], [6, 97]]], { stroke: look.copper, thick: 5 });
    g.with({ at: [12, -6], rot: 0.86 }, () => {
      for (const f of [1, -1]) g.with({ scale: [f, 1] }, () => {
        g.line("M4 30 C8 52 6 74 14 96", { stroke: k, thick: 7 }).line("M9 30 C20 48 22 64 36 82", { stroke: k, thick: 7 }).line("M12 27 C28 38 38 50 58 60", { stroke: k, thick: 7 }).line("M13 22 C34 24 48 32 72 32", { stroke: k, thick: 6 });
        g.poly("M0 -100 C22 -92 52 -70 66 -50 C48 -42 30 -40 18 -40 Z", { fill: shade(k, -0.25) }); cut(g, look, "M20 -78 C32 -70 42 -62 50 -53", 2.6);
      });
      g.poly("M0 -104 C12 -84 25 -54 23 -22 C22 -6 18 6 13 12 L-13 12 C-18 6 -22 -6 -23 -22 C-25 -54 -12 -84 0 -104 Z", { fill: k }).ellipse([0, 20], 17, 15, { fill: k });
      cut(g, look, "M-19 10 C-8 15 8 15 19 10 M-6 -74 L-2 -66 M5 -58 L9 -50 M-10 -44 L-6 -36 M4 -30 L8 -22 M-12 -16 L-8 -8", 3);
      for (const f of [1, -1]) g.circle([f * 10, 23], 5.4, { fill: look.cream }).circle([f * 10.5, 23], 2.4, { fill: k });
    });
  },
};
/** What a set of clues fits best, by [flies, beak, feathers, fur]. */
export const NAMES = { "0000": "Fish", "1000": "Butterfly", "0100": "Turtle", "1100": "Flying squid", "0110": "Penguin", "1110": "Owl", "0001": "Cat", "1001": "Bat", "0101": "Platypus" };
