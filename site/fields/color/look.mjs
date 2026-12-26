// Color is printed on warm white paper, and the paper, the tools and the dishes all stay quiet, because here the color is the event.
// blue, yellow and red are real paints: parts.mjs holds the light each one sends back, and works out every mixture from that.
export default {
  dark: false,
  ground: "#f1ebdd", ink: "#231f1c", soft: "#675e52", rule: "#d8cfba", edge: "#1b1613", shadow: "#4b3a24",
  // materials, the same in every drawing of the field
  blue: "#0055ae",    // the drop to follow
  yellow: "#f0c32d",  // the paint it falls into
  green: "#448754",   // one part of that blue in four parts of that yellow
  red: "#cd4133",     // the third paint
  cream: "#fcf7eb",   // white paper, card and porcelain
  steel: "#aeb1aa",   // ferrules, frames and rims
  wood: "#87492c",    // handles
  night: "#1d1922",   // a dark screen or a dark room. Use it with flood
};
