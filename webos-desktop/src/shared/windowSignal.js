export function windowSignal(win) {
  if (!win) return undefined;
  if (!win.cleanupSignal) {
    const controller = new AbortController();
    win.addEventListener("remove", () => controller.abort(), { once: true });
    win.cleanupSignal = controller.signal;
  }
  return win.cleanupSignal;
}
