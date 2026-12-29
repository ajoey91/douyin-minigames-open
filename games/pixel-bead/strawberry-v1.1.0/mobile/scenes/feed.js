// Reserve only the beads actually touched. Demo beads never enter the save.
export function previewTap(cells, x, y) {
  const distance = (b) => (x - b.x) ** 2 + (y - b.y) ** 2;
  return cells
    .filter((b) => b.at < 0 && !b.pending && distance(b) <= 58 ** 2)
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 5);
}
