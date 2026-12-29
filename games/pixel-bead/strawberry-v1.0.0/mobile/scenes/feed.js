export function previewTap(cells, x, y) {
  const remaining = cells.filter((b) => !b.preview);
  const distance = (b) => (x - b.x) ** 2 + (y - b.y) ** 2;
  return remaining.sort((a, b) => distance(a) - distance(b)).slice(0, 5);
}
