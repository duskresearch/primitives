// The questions, word for word from the fields. page.mjs checks each against its field when the page is built.
// long: how many screens of scrolling each takes, up to the next. act: how many of them belong to the question itself, before the next one comes in.
export const ASKS = [
  { id: "hole", from: "spacetime/black-hole", act: 0.55, long: 1.5, ask: "Why can nothing get out of a black hole, not even light?" },
  { id: "zipper", from: "objects/zipper", act: 0.6, long: 1.8, ask: "Why won’t a zipper close without its slider?" },
];
