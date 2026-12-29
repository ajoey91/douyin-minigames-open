// Peg coordinates define the full hit region, including the gap between beads.
export function cellAt(cells, x, y) {
  const cx = 80 + 40 * Math.round((x - 80) / 40),
    cy = 280 + 40 * Math.round((y - 280) / 40);
  return cells.find((b) => b.x === cx && b.y === cy);
}
export function previewTap(cells, x, y) {
  const b = cellAt(cells, x, y);
  return b && b.at < 0 && !b.pending ? [b] : [];
}
