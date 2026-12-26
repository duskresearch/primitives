// Weather is printed on the blue-gray of an overcast noon. One thing on it is red: the parcel of air.
export default {
  dark: false,
  ground: "#b7c6d3", ink: "#1b2a37", soft: "#3a4d5e", rule: "#98abbb", edge: "#1c2a37", shadow: "#2a3f52",
  // materials, the same in every drawing of the field
  parcel: "#d9452c",  // the skin around the parcel of air and its string. Nothing else is this red
  cloud: "#f4efe2",   // cloud in sunlight, snow and ice
  storm: "#5b6886",   // cloud in its own shade, slate, wet stone
  sea: "#386f84",     // water in any form
  cold: "#31668c",    // cold air, always. Warm air is sun mixed toward the parcel
  grass: "#8d9d63",   // fields and trees
  soil: "#9b7150",    // cut earth, timber
  sun: "#f1b74b",     // sunlight, ripe wheat, and warm air when mixed toward the parcel
  paper: "#efe3c6",   // tags, dials, plaster walls, dry sand
  night: "#202e3b",   // the inside of a storm (flood)
  deep: "#24566a",    // open sea seen from above (flood)
};
