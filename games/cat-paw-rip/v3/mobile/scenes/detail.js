export function dragPaper(x, y, mode, prev, rip, done) {
  let [u, v] = prev || [x, y],
    n = Math.max(
      1,
      Math.ceil(Math.hypot(x - u, y - v) / (mode === 0 ? 10 : 22)),
    );
  for (let k = 1; k <= n && !done(); k++)
    rip(
      Math.round(u + ((x - u) * k) / n),
      Math.round(v + ((y - v) * k) / n),
      mode,
    );
}
