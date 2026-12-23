import { bindEvent } from "../shared/domUtils.js";

const WALLPAPER = ".session-background, #desktop, .seasonal-layer";
const CONTROLS = "button, a, input, .icon, .window, #taskbar";

export function watchWallpaperClicks(layer, onClick) {
  const handlePointer = (event) => {
    const { target } = event;
    if (event.button !== 0 || !(target instanceof Element)) return;
    if (!target.closest(WALLPAPER) || target.closest(CONTROLS)) return;
    const bounds = layer.getBoundingClientRect();
    onClick(event.clientX - bounds.left, event.clientY - bounds.top);
  };
  bindEvent(window, "pointerdown", handlePointer, { passive: true });
  return () => window.removeEventListener("pointerdown", handlePointer);
}
