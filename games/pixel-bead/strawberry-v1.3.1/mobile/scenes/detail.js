export function trace(from, to, place) {
  const [x, y] = from || to,
    dx = to[0] - x,
    dy = to[1] - y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 12));
  for (let i = 1; i <= steps; i++)
    place(x + (dx * i) / steps, y + (dy * i) / steps);
}
