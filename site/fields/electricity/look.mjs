// Electricity is printed on olive black, the inside of an instrument case, so hot wire and moving charge can glow.
// Yellow is kept for charge and for nothing else. Red is a north pole or a plus end, teal is a south pole or a minus end.
export default {
  dark: true,
  ground: "#1a180d", ink: "#f3e9b8", soft: "#b3a87c", rule: "#3b3620", edge: "#0b0a05", shadow: "#050402",
  // materials, the same in every drawing of the field
  charge: "#ffe04f",     // electrons, wherever they are
  copper: "#c8764a",     // wire, coils, bridges
  brass: "#b4965a",      // posts, screws, contacts, cases
  iron: "#85877b",       // cores, magnets' bodies, zinc, tungsten
  porcelain: "#e2d8bb",  // everything that must not conduct
  vermilion: "#cb4a31",  // north poles, plus ends, handles, the wrapper of the battery
  teal: "#4c8088",       // south poles, minus ends, coil ends
  glass: "#bccbb2",      // bulbs, jars, rods
};
