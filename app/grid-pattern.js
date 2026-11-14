export const width = 24;
export const height = 18;
export const blank = "pearl";

const heart = [
  ".###...###.",
  "#####.#####",
  "###########",
  "###########",
  ".#########.",
  "..#######..",
  "...#####...",
  "....###....",
  ".....#.....",
];

export const cells = Array.from({ length: width * height }, (_, id) => ({
  id,
  row: Math.floor(id / width),
  column: id % width,
}));

export function placeHeart(pattern, row, column, color) {
  const top = row - Math.floor(heart.length / 2);
  const left = column - Math.floor(heart[0].length / 2);
  if (top < 0 || top + heart.length > height || left < 0 || left + heart[0].length > width) return null;
  const next = [...pattern];
  heart.forEach((line, y) => Array.from(line).forEach((cell, x) => {
    if (cell === "#") next[(top + y) * width + left + x] = color;
  }));
  return next;
}

export function makeGuide(pattern, { bottom, right, alternate }) {
  const items = [];
  for (let index = 0; index < height; index++) {
    const row = bottom ? height - 1 - index : index;
    const reverse = alternate && index % 2 !== 0 ? !right : right;
    let group;
    for (let position = 0; position < width; position++) {
      const column = reverse ? width - 1 - position : position;
      const id = row * width + column;
      const color = pattern[id];
      if (!group || group.color !== color) {
        group = { row, rowNumber: index + 1, reverse, color, start: position + 1, ids: [] };
        items.push(group);
      }
      group.ids.push(id);
    }
  }
  return items;
}
