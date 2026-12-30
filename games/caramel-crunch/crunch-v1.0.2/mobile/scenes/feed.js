export function tapOnly(t) {
  return !t.drag && Date.now() - t.start < 550;
}
