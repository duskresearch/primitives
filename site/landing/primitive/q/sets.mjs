// Where every line stands, set by hand, once for a wide page (1440 by 900) and once for a tall one (390 wide, as high as the phone).
// t: words, x and y: where the line starts and its baseline, s: size, n: { letter number: nudge in ems }. On a tall page y is [share of the height, plus so many units].
// page.mjs turns this into HTML, so the words stand in the same places without JavaScript. The scenes turn it into outlines.
export const SETS = {
  hole: {
    wide: [{ t: "Why can nothing", x: 50, y: 222, s: 172 }, { t: "get out of a black", x: 52, y: 400, s: 172 }, { t: "hole, not even", x: 48, y: 578, s: 172 }, { t: "light?", x: 50, y: 756, s: 172 }],
    tall: [{ t: "Why can", x: 16, y: [0.165, 0], s: 78 }, { t: "nothing", x: 16, y: [0.165, 77], s: 78 }, { t: "get out of", x: 16, y: [0.165, 154], s: 78 }, { t: "a black", x: 16, y: [0.165, 231], s: 78 }, { t: "hole, not", x: 16, y: [0.165, 308], s: 78 }, { t: "even light?", x: 16, y: [0.165, 385], s: 78 }],
  },
  zipper: { // the l of "close" rises into the gap that is left for it in the line above
    wide: [{ t: "Why won’t a zipper", x: 52, y: 190, s: 144, n: { 3: 0.62, 4: 0.62, 5: 0.62, 6: 0.62, 7: 0.62, 8: 0.58, 9: 0.54, 10: 0.54, 11: 0.54, 12: 0.54, 13: 0.54, 14: 0.54 } }, { t: "close", x: 98, y: 562, s: 514 }, { t: "without its slider?", x: 54, y: 756, s: 156 }],
    tall: [{ t: "Why won’t", x: 17, y: [0.18, 0], s: 82 }, { t: "a zipper", x: 18, y: [0.18, 80], s: 82 }, { t: "close", x: 14, y: [0.47, 38], s: 190 }, { t: "without", x: 18, y: [0.68, 0], s: 82 }, { t: "its slider?", x: 18, y: [0.68, 80], s: 82 }],
  },
  snake: {
    wide: [{ t: "How does", x: 48, y: 244, s: 224 }, { t: "a snake move", x: 54, y: 474, s: 224 }, { t: "without legs?", x: 42, y: 704, s: 224 }],
    tall: [{ t: "How does", x: 16, y: [0.18, 0], s: 88 }, { t: "a snake", x: 18, y: [0.18, 104], s: 88 }, { t: "move", x: 18, y: [0.18, 208], s: 88 }, { t: "without", x: 16, y: [0.18, 312], s: 88 }, { t: "legs?", x: 18, y: [0.18, 416], s: 88 }],
  },
};
export const BOX = { wide: [1440, 900], tall: [390, 844] };
export const yOf = (y, H) => (Array.isArray(y) ? y[0] * H + y[1] : y);
