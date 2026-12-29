export function tapPaper(x, y, api) {
  api.rip(x, y, 1);
  api.burst(x, y, 16, true);
}
