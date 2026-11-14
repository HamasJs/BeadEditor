export const colors = {
  cream: { name: "Ivory", fill: "#f4dfb7", ink: "#352820" },
  rose: { name: "Rose", fill: "#b94f65", ink: "#fff" },
  sage: { name: "Forest", fill: "#37664f", ink: "#fff" },
  amber: { name: "Honey", fill: "#edae54", ink: "#382610" },
};

// Coordinates are schematic. Each numbered position represents one physical bead.
export const beads = {
  1: [60, 90, "rose"],
  2: [115, 38, "rose"],
  3: [115, 142, "cream"],
  4: [170, 90, "amber"],
  5: [225, 38, "sage"],
  6: [225, 142, "cream"],
  7: [280, 90, "sage"],
  8: [280, 194, "sage"],
  9: [225, 246, "sage"],
  10: [170, 194, "amber"],
  11: [60, 194, "rose"],
  12: [115, 246, "rose"],
};

export const units = [
  { label: "Top left", ids: [1, 2, 4, 3], x: 115, y: 90 },
  { label: "Top right", ids: [4, 5, 7, 6], x: 225, y: 90 },
  { label: "Bottom right", ids: [6, 8, 9, 10], x: 225, y: 194 },
  { label: "Bottom left", ids: [3, 10, 12, 11], x: 115, y: 194 },
];

// Negative IDs mark the thread end that picks up the new physical bead.
export const steps = [
  ["1 · Row 1, first unit (cross)", [-2, -4], [-3, 4]],
  ["2 · Row 1, extend (cross)", [-5, -7], [-6, 7]],
  ["3 · Turn to the next row", [6], [5, 4, 6]],
  ["4 · Row 2, first unit (cross)", [-8, -9, -10], [10]],
  ["5 · Row 2, extend (cross)", [3, -11, -12], [12]],
];

