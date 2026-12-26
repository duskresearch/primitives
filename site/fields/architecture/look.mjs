// Architecture is printed on the color of dry limestone. A red line is a push, a blue line is a pull.
export default {
  dark: false,
  ground: "#e2d4b9", ink: "#2d2417", soft: "#655540", rule: "#c5b492", edge: "#2a2015", shadow: "#4b3517",
  // the two forces, the same in every drawing of the field. Nothing else is ever this red or this blue
  load: "#d23f22",    // the iron weight, and every push it causes
  pull: "#1f6795",    // everything that is stretched
  // materials
  stone: "#ece1c8",   // cut limestone: columns, blocks, arches
  slate: "#8e9a90",   // gray-green stone, for the second color in a pattern and for footings
  timber: "#bd8a50",  // beams, frames, planks and centering
  iron: "#59646a",    // plates, rods, cables and steel sections
  brick: "#b98563",   // brick and roof tile
  linen: "#f6eedb",   // plaster, sailcloth and pale edges
  earth: "#a88c65",   // the ground, cut open
};
