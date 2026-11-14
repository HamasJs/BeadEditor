export const panel = { columns: 8, rows: 5, width: 608, height: 388 };

export const palette = {
  pearl: { name: "Pearl", fill: "#f3e9d6" },
  orchid: { name: "Orchid", fill: "#9f3f66" },
  honey: { name: "Honey", fill: "#e9b352" },
  jade: { name: "Jade", fill: "#67a28d" },
  night: { name: "Midnight", fill: "#34495d" },
};

export function beadColor(key) {
  return palette[key] ?? { name: key.toUpperCase(), fill: key };
}

export const frames = {
  gold: { name: "Gold", fill: "#b38a49" },
  silver: { name: "Silver", fill: "#aeb6c2" },
  rose: { name: "Rose gold", fill: "#bc8477" },
  black: { name: "Black", fill: "#373638" },
  antique: { name: "Antique", fill: "#7c6541" },
};

export const presets = {
  orchid: { name: "Orchid", petal: "orchid", center: "honey", background: "pearl" },
  jade: { name: "Jade", petal: "jade", center: "honey", background: "pearl" },
  night: { name: "Midnight", petal: "pearl", center: "honey", background: "night" },
};

const flowerCenters = Array.from({ length: panel.columns * panel.rows }, (_, index) => {
  const row = Math.floor(index / panel.columns);
  return { id: index + 1, x: 52 + (index % panel.columns) * 70 + (row % 2) * 16, y: 52 + row * 71 };
});

export const flowers = flowerCenters.map(({ id, x, y }) => ({
  id, x, y,
  beads: [
    { id: `f${id}-center`, x, y, kind: "center" },
    ...Array.from({ length: 6 }, (_, petal) => {
      const angle = (petal * Math.PI) / 3 - Math.PI / 2;
      return {
        id: `f${id}-petal-${petal + 1}`,
        x: x + 17 * Math.cos(angle),
        y: y + 17 * Math.sin(angle),
        kind: "petal",
      };
    }),
  ],
}));

const filler = [];
for (let row = 0, y = 16; y < panel.height - 12; row++, y += 15) {
  for (let column = 0, x = 17 + (row % 2) * 8; x < panel.width - 12; column++, x += 17) {
    const overlaps = flowers.some(flower => flower.beads.some(
      bead => Math.hypot(bead.x - x, bead.y - y) < 15.25,
    ));
    if (!overlaps) filler.push({ id: `b${row}-${column}`, x, y, kind: "background" });
  }
}

export const floralBeads = [...filler, ...flowers.flatMap(flower => flower.beads)];
export const flowerIds = new Set(flowers.flatMap(flower => flower.beads.map(bead => bead.id)));

export function presetColors(key) {
  return Object.fromEntries(floralBeads.map(bead => [bead.id, presets[key][bead.kind]]));
}
